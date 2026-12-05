import { randomBytes, randomUUID } from 'node:crypto';
import {
  query,
  inTransaction,
  recordRateHit,
  ipIdentifier,
  type SQLRunner,
} from '../registration-db';
import {
  emailKey,
  validateRegistration,
  registrationCutoff,
  resolvePolicy,
  type Policy,
} from '../registration-core';
import { venueById } from '../../data/venues';
import { isPublic, localToday, type Event } from '../event-system';
import {
  fail,
  matches,
  start,
  end,
  digest,
  redemption,
  keyed,
  windowOpen,
  type Campaign,
  type PromotionalItem,
} from './model';

export const table = 'fde_registration.';
export function enabled() {
  return (
    process.env.FDE_PARTNER_CAMPAIGNS === 'true' &&
    (process.env.FDE_SESSION_SECRET?.length ?? 0) >= 32
  );
}
export async function campaign(
  slug: string,
  run: SQLRunner = query,
  lock = false,
) {
  const [c] = await run<Campaign>(
    'SELECT * FROM ' +
      table +
      'campaigns WHERE slug=$1' +
      (lock ? ' FOR UPDATE' : ''),
    [slug],
  );
  if (!c) return fail('Campaign unavailable.', 404);
  return c;
}
export async function audit(
  run: SQLRunner,
  id: string | null,
  event: string | null,
  actor: string,
  action: string,
  reason?: string,
) {
  await run(
    'INSERT INTO ' +
      table +
      'audit(id,registration_id,event_id,actor_id,action,reason) VALUES($1,$2,$3,$4,$5,$6)',
    [randomUUID(), id, event, actor, action, reason ?? null],
  );
}
export async function message(
  run: SQLRunner,
  id: string,
  kind: string,
  revision: string,
  due = new Date(),
) {
  await run(
    'INSERT INTO ' +
      table +
      'campaign_messages(registration_id,kind,revision,due_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
    [id, kind, revision, due],
  );
}
export async function limitAttempt(ip: string, bucket: string) {
  await inTransaction((run) =>
    recordRateHit(
      run,
      ipIdentifier(ip, process.env.FDE_SESSION_SECRET!, bucket),
      30,
      15,
    ),
  );
}
export async function totals(c: Campaign, run: SQLRunner = query) {
  const [r] = await run<{ slots: number; cost: number; liability: number }>(
    `SELECT count(*) FILTER(WHERE holds_slot)::int slots,
 coalesce(sum(unit_cents) FILTER(WHERE state='redeemed'),0)::int cost,
 coalesce(sum(unit_cents) FILTER(WHERE state='reserved'),0)::int liability FROM ${table}campaign_claims WHERE campaign=$1`,
    [c.slug],
  );
  const funds =
    Math.min(
      c.config.budgetCents -
        Math.max(c.config.adCents, c.config.verifiedAdCents ?? 0),
      c.config.reimbursementBudgetCents ?? Infinity,
    ) -
    r.cost -
    r.liability;
  const counts = c.config.items
    ? await run<{ item_id: string; count: number }>(
        `SELECT item_id,count(*)::int FROM ${table}campaign_claims
      WHERE campaign=$1 AND item_id IS NOT NULL AND state IN ('reserved','redeemed') GROUP BY item_id`,
        [c.slug],
      )
    : [];
  const slots = Math.max(0, c.config.capacity - r.slots);
  const items = (c.config.items ?? [])
    .filter((item) => item.active)
    .map((item) => ({
      ...item,
      remaining: Math.max(
        0,
        (item.limit ?? slots) -
          (item.limit === null
            ? 0
            : (counts.find((row) => row.item_id === item.id)?.count ?? 0)),
      ),
    }));
  let available = 0;
  let remainingFunds = Math.max(0, funds);
  for (const item of [...items].sort(
    (a, b) => a.reimbursementCents - b.reimbursementCents,
  )) {
    const quantity = Math.min(
      item.remaining,
      slots - available,
      item.reimbursementCents
        ? Math.floor(remainingFunds / item.reimbursementCents)
        : slots,
    );
    available += quantity;
    remainingFunds -= quantity * item.reimbursementCents;
  }
  return {
    ...r,
    funds,
    available:
      c.config.items === undefined
        ? Math.min(
            slots,
            c.config.unitCents
              ? Math.max(0, Math.floor(funds / c.config.unitCents))
              : slots,
          )
        : available,
    items: items.filter(
      (item) => item.remaining > 0 && item.reimbursementCents <= funds,
    ),
  };
}

// Called only while the campaign row is locked, including guest and host substitutions.
async function chooseItem(
  c: Campaign,
  run: SQLRunner,
  id: unknown,
  current?: { item_id: string; unit_cents: number },
): Promise<PromotionalItem | undefined> {
  if (c.config.items === undefined) return undefined;
  const item = c.config.items.find((item) => item.active && item.id === id);
  if (!item) return fail('Choose an available promotional item.', 400);
  if (current?.item_id === item.id) return undefined;
  const ledger = await totals(c, run);
  if (item.reimbursementCents > ledger.funds + (current?.unit_cents ?? 0))
    fail('This selection exceeds the remaining promotional budget.');
  if (item.limit !== null) {
    const [{ count }] = await run<{ count: number }>(
      `SELECT count(*)::int FROM ${table}campaign_claims WHERE campaign=$1 AND item_id=$2 AND state IN ('reserved','redeemed')`,
      [c.slug, item.id],
    );
    if (count >= item.limit) fail('This shareable is no longer available.');
  }
  return item;
}
async function saveItem(
  run: SQLRunner,
  registrationId: string,
  item: PromotionalItem,
) {
  await run(
    `UPDATE ${table}campaign_claims SET item_id=$2,item_name=$3,retail_cents=$4,unit_cents=$5 WHERE registration_id=$1`,
    [
      registrationId,
      item.id,
      item.name,
      item.retailCents,
      item.reimbursementCents,
    ],
  );
}
export async function settleExpired(c: Campaign, run: SQLRunner, now: Date) {
  const rows = await run<{ registration_id: string; event_id: string }>(
    `UPDATE ${table}campaign_claims x SET state='expired',decision_at=$2,holds_slot=$3
 FROM ${table}registrations r WHERE r.id=x.registration_id AND x.campaign=$1 AND x.state='reserved'
 AND ((x.event_end<=$2 AND NOT x.schedule_changed) OR $4::boolean) RETURNING x.registration_id,r.event_id`,
    [
      c.slug,
      now,
      !c.config.releaseExpired,
      !!c.config.endDate && localToday(now) > c.config.endDate,
    ],
  );
  for (const row of rows)
    await audit(
      run,
      row.registration_id,
      row.event_id,
      'system',
      'campaign_expired',
    );
}
async function validEvent(
  c: Campaign,
  catalog: Event[],
  eventId: string,
  run: SQLRunner,
  now: Date,
) {
  const e = catalog.find((e) => e.id === eventId);
  if (!e || !matches(c, e, venueById(c.venue_id)) || start(e) <= now)
    return fail('Choose an available upcoming game night.');
  const [saved] = await run<Policy>(
    'SELECT * FROM ' + table + 'event_policies WHERE event_id=$1 FOR SHARE',
    [e.id],
  );
  const policy = resolvePolicy(e, venueById(c.venue_id), saved);
  if (
    !policy.enabled ||
    registrationCutoff(e, venueById(c.venue_id), policy) <= now
  )
    fail('Registration has closed for that event.');
  return e;
}
export async function eligibleList(
  c: Campaign,
  catalog: Event[],
  now = new Date(),
) {
  const policies = await query<Policy>(
    'SELECT * FROM ' + table + 'event_policies',
  );
  const v = venueById(c.venue_id);
  return catalog.filter((e) => {
    if (!matches(c, e, v) || start(e) <= now) return false;
    const p = resolvePolicy(
      e,
      v,
      policies.find((p) => p.event_id === e.id),
    );
    return p.enabled && registrationCutoff(e, v, p) > now;
  });
}
type Input = Record<string, unknown>;
export async function reserve(
  slug: string,
  b: Input,
  catalog: Event[],
  ip: string,
  device: string,
) {
  await limitAttempt(ip, 'partner-claim');
  let input: ReturnType<typeof validateRegistration>;
  try {
    input = validateRegistration(b);
  } catch (e) {
    return fail((e as Error).message, 400);
  }
  const email = String(b.email ?? '')
    .trim()
    .toLowerCase();
  if (email.length > 254 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email))
    fail('Enter a valid email address.', 400);
  const phone =
    b.sms === true ? String(b.phone ?? '').replace(/[^0-9+]/g, '') : null;
  if (b.sms === true && !/^\+?1?\d{10}$/.test(phone || ''))
    fail('Enter a phone number for Text Club enrollment.', 400);
  return inTransaction(async (run) => {
    const c = await campaign(slug, run, true);
    const [{ now }] = await run<{ now: Date }>(
      'SELECT clock_timestamp() AS now',
    );
    if (!windowOpen(c, now)) fail('This campaign is closed.');
    const e = await validEvent(c, catalog, input.eventId, run, now);
    await settleExpired(c, run, now);
    const ordinary = b.ordinary === true;
    if (!ordinary && c.config.firstTime && b.firstTime !== true)
      fail('Confirm first-time eligibility.', 400);
    const identity = keyed('campaign-guest', email);
    const deviceKey = emailKey(e.id, device, process.env.FDE_SESSION_SECRET!);
    const existing = (
      await run<any>(
        `SELECT r.*,x.campaign,x.state,x.manage_code FROM ${table}registrations r LEFT JOIN ${table}campaign_claims x ON x.registration_id=r.id
   WHERE r.event_id=$1 AND r.device_key=$2 FOR UPDATE OF r`,
        [e.id, deviceKey],
      )
    )[0];
    if (
      existing?.campaign === slug &&
      existing.email === email &&
      !existing.cancelled_at
    )
      return { manage: existing.manage_code };
    if (
      existing?.campaign ||
      existing?.cancelled_at ||
      existing?.reward_kind === 'appetizer'
    )
      fail('Open your existing confirmation to manage this group.');
    if (
      !ordinary &&
      c.config.items !== undefined &&
      b.householdConfirmed !== true
    )
      fail(
        'Confirm your household has not redeemed an offer from this campaign.',
        400,
      );
    let item: PromotionalItem | undefined;
    if (!ordinary) {
      if ((await totals(c, run)).available < 1)
        fail('All offers are claimed. You can still register for game night.');
      item = await chooseItem(c, run, b.itemId);
      const prior = await run(
        `SELECT 1 FROM ${table}campaign_claims x JOIN ${table}registrations r ON r.id=x.registration_id
    LEFT JOIN ${table}checkins h ON h.registration_id=r.id JOIN ${table}campaigns p ON p.slug=x.campaign
    WHERE x.identity_key=$1 AND ((x.campaign=$2 AND x.state IN ('reserved','redeemed')) OR ($3 AND p.venue_id=$4 AND h.registration_id IS NOT NULL)) LIMIT 1`,
        [identity, slug, c.config.firstTime, c.venue_id],
      );
      if (prior.length)
        fail(
          'An offer is unavailable for this group. You may register without one.',
        );
    }
    const id = existing?.id ?? randomUUID(),
      manage = 'PC-' + randomBytes(24).toString('hex');
    const fields = [
      id,
      e.id,
      manage,
      input.name,
      email,
      emailKey(e.id, email, process.env.FDE_SESSION_SECRET!),
      input.groupSize,
      deviceKey,
    ];
    if (existing)
      await run(
        `UPDATE ${table}registrations SET name=$2,email=$3,email_key=$4,group_size=$5 WHERE id=$1`,
        [id, input.name, email, fields[5], input.groupSize],
      );
    else
      await run(
        `INSERT INTO ${table}registrations(id,event_id,code,name,email,email_key,group_size,device_key,reward_kind) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'none')`,
        fields,
      );
    const source =
      b.source === c.config.utmSource
        ? c.config.utmSource
        : 'direct_or_unknown';
    await run(
      `INSERT INTO ${table}campaign_claims(registration_id,campaign,identity_key,redemption_hash,state,holds_slot,unit_cents,offer,minimum_cents,first_time,source,event_start,event_end,newsletter,sms,contact_phone,manage_code)
   VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        id,
        slug,
        identity,
        digest(redemption(manage)),
        ordinary ? 'ordinary' : 'reserved',
        !ordinary,
        ordinary ? 0 : (item?.reimbursementCents ?? c.config.unitCents),
        ordinary ? '' : c.config.offer,
        ordinary ? 0 : c.config.minimumCents,
        b.firstTime === true,
        source,
        start(e),
        end(e),
        b.newsletter === true,
        b.sms === true,
        phone,
        manage,
      ],
    );
    if (!ordinary) {
      if (item) {
        await saveItem(run, id, item);
        await audit(run, id, e.id, 'guest', 'campaign_item_selected', item.id);
      }
      await run(
        `UPDATE ${table}campaign_claims SET dine_in=$2,one_per_table=$3 WHERE registration_id=$1`,
        [id, c.config.dineIn ?? false, c.config.onePerTable ?? false],
      );
    }
    await audit(run, id, e.id, 'guest', 'campaign_registered', slug);
    await message(run, id, 'confirmation', e.id);
    if (b.newsletter === true)
      await message(run, id, 'newsletter', 'consent-v1');
    if (+start(e) - 86400000 > +now)
      await message(run, id, 'reminder', e.id, new Date(+start(e) - 86400000));
    return { manage };
  });
}
export async function guestRecord(code: string, run: SQLRunner = query) {
  if (!/^PC-[0-9a-f]{48}$/.test(code))
    return fail('Confirmation unavailable.', 404);
  const [r] = await run<any>(
    `SELECT r.id,r.code,r.event_id,r.name,r.group_size,r.cancelled_at,r.email,x.* FROM ${table}registrations r JOIN ${table}campaign_claims x ON x.registration_id=r.id WHERE x.manage_code=$1`,
    [code],
  );
  if (!r) return fail('Confirmation unavailable.', 404);
  return r;
}
export async function change(
  code: string,
  action: string,
  eventId: string,
  catalog: Event[],
  device: string,
  itemId?: unknown,
) {
  return inTransaction(async (run) => {
    const lookup = await guestRecord(code, run),
      c = await campaign(lookup.campaign, run, true);
    const [{ now }] = await run<{ now: Date }>(
      'SELECT clock_timestamp() AS now',
    );
    const r = await guestRecord(code, run);
    if (action === 'item') {
      if (
        r.state !== 'reserved' ||
        r.cancelled_at ||
        !windowOpen(c, now) ||
        r.event_end <= now
      )
        fail('Shareable changes are closed for this registration.');
      const item = await chooseItem(c, run, itemId, r);
      if (item) {
        await saveItem(run, r.id, item);
        await audit(
          run,
          r.id,
          r.event_id,
          'guest',
          'campaign_item_changed',
          item.id,
        );
      }
      return { ok: true };
    }
    if (
      !['reserved', 'ordinary'].includes(r.state) ||
      r.cancelled_at ||
      (await checked(run, r.id))
    )
      fail('Changes are closed for this registration.');
    if (action === 'cancel') {
      await run(
        'UPDATE ' + table + 'registrations SET cancelled_at=$2 WHERE id=$1',
        [r.id, now],
      );
      await run(
        'UPDATE ' +
          table +
          "campaign_claims SET state='canceled',holds_slot=(holds_slot AND $2),decision_at=$3 WHERE registration_id=$1",
        [r.id, !c.config.releaseCanceled, now],
      );
    } else if (action === 'transfer') {
      const original = catalog.find((e) => e.id === r.event_id);
      const displaced =
        !original ||
        !isPublic(original) ||
        !['scheduled', 'rescheduled'].includes(original.status) ||
        !original.startTime ||
        +start(original) !== +r.event_start;
      if (!windowOpen(c, now) || (!displaced && r.event_end <= now))
        fail('The transfer window has closed.');
      const e = await validEvent(c, catalog, eventId, run, now);
      if (e.id === r.event_id && +start(e) === +r.event_start)
        return { ok: true };
      await run(
        'UPDATE ' +
          table +
          'registrations SET event_id=$2,email_key=$3,device_key=$4 WHERE id=$1',
        [
          r.id,
          e.id,
          emailKey(e.id, r.email, process.env.FDE_SESSION_SECRET!),
          emailKey(e.id, device, process.env.FDE_SESSION_SECRET!),
        ],
      );
      await run(
        'UPDATE ' +
          table +
          'campaign_claims SET event_start=$2,event_end=$3,schedule_changed=false WHERE registration_id=$1',
        [r.id, start(e), end(e)],
      );
    } else fail('Unknown change.', 400);
    await run(
      'UPDATE ' +
        table +
        "campaign_messages SET state='skipped' WHERE registration_id=$1 AND state='pending' AND kind='reminder'",
      [r.id],
    );
    if (action === 'transfer') {
      const e = catalog.find((e) => e.id === eventId)!;
      if (+start(e) - 86400000 > +now)
        await message(
          run,
          r.id,
          'reminder',
          e.id + '-' + now.toISOString(),
          new Date(+start(e) - 86400000),
        );
    }
    await message(run, r.id, action, now.toISOString());
    await audit(
      run,
      r.id,
      r.event_id,
      'guest',
      'campaign_' + action,
      action === 'transfer' ? eventId : undefined,
    );
    return { ok: true };
  });
}
async function checked(run: SQLRunner, id: string) {
  return (
    (
      await run(
        'SELECT 1 FROM ' + table + 'checkins WHERE registration_id=$1',
        [id],
      )
    ).length > 0
  );
}
export async function hostAction(b: Input, actor: string, catalog: Event[]) {
  const eventId = String(b.eventId),
    action = String(b.action);
  return inTransaction(async (run) => {
    const c = await campaign(String(b.slug), run, true);
    const e = catalog.find((e) => e.id === eventId);
    if (
      !e ||
      e.venueId !== c.venue_id ||
      !isPublic(e) ||
      !['scheduled', 'rescheduled'].includes(e.status) ||
      !e.startTime
    )
      return fail('Event unavailable.');
    const [{ now }] = await run<{ now: Date }>(
      'SELECT clock_timestamp() AS now',
    );
    if (action === 'return') {
      if (localToday(now) !== e.date || now >= end(e))
        fail('Verify returns during the event date.');
      const identity = keyed(
        'campaign-guest',
        String(b.email || '')
          .trim()
          .toLowerCase(),
      );
      const found = await run(
        `SELECT 1 FROM ${table}campaign_claims x JOIN ${table}registrations r ON r.id=x.registration_id JOIN ${table}checkins h ON h.registration_id=r.id WHERE x.campaign=$1 AND x.identity_key=$2 AND r.event_id<>$3 AND h.checked_in_at<$4 LIMIT 1`,
        [c.slug, identity, e.id, now],
      );
      if (!found.length)
        fail('No earlier verified attendance for this campaign.');
      await run(
        'INSERT INTO ' +
          table +
          'campaign_returns(campaign,identity_key,event_id,actor) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [c.slug, identity, e.id, actor],
      );
      return { ok: true };
    }
    const byCode = action === 'redeem';
    const [r] = await run<any>(
      `SELECT r.id,x.* FROM ${table}registrations r JOIN ${table}campaign_claims x ON x.registration_id=r.id WHERE r.event_id=$1 AND x.campaign=$2 AND ${byCode ? 'x.redemption_hash' : 'r.id'}=$3 AND r.cancelled_at IS NULL FOR UPDATE OF x`,
      [
        e.id,
        c.slug,
        byCode
          ? digest(
              String(b.code || '')
                .replace(/[ -]/g, '')
                .toUpperCase(),
            )
          : String(b.registrationId),
      ],
    );
    if (!r || (byCode && b.registrationId && r.id !== b.registrationId))
      fail('No matching registration for this event.');
    if (byCode && r.state === 'redeemed')
      fail('This code was already redeemed.');
    if (byCode && r.state === 'expired') fail('This offer has expired.');
    if (action === 'no_show') {
      if (
        now < end(e) ||
        !['reserved', 'expired', 'ordinary'].includes(r.state) ||
        (await checked(run, r.id))
      )
        fail('No-show is available after the event for absent groups.');
      await run(
        'UPDATE ' +
          table +
          "campaign_claims SET state='no_show',holds_slot=$2,decision_at=$3 WHERE registration_id=$1",
        [r.id, r.state !== 'ordinary' && !c.config.releaseNoShow, now],
      );
    } else {
      if (
        !['redeem', 'attend'].includes(action) ||
        !['reserved', 'ordinary'].includes(r.state) ||
        localToday(now) !== e.date ||
        now >= end(e) ||
        +r.event_start !== +start(e)
      )
        fail('This registration is unavailable for check-in.');
      const n = Number(b.actual),
        fresh = Number(b.newAttendees);
      if (
        !Number.isInteger(n) ||
        n < 1 ||
        n > 50 ||
        !Number.isInteger(fresh) ||
        fresh < 0 ||
        fresh > n
      )
        fail('Check actual and first-time attendee counts.', 400);
      if (
        byCode &&
        (!windowOpen(c, now) ||
          r.state !== 'reserved' ||
          (r.minimum_cents > 0 && b.purchaseVerified !== true))
      )
        fail('Check the offer status and qualifying purchase.');
      const household =
        typeof b.householdHistory === 'string' ? b.householdHistory : 'unknown';
      if (!['new', 'returning', 'unknown'].includes(household))
        fail('Choose a household attendance history.', 400);
      const returning =
        b.returningAttendees === undefined || b.returningAttendees === null
          ? null
          : Number(b.returningAttendees);
      if (
        returning !== null &&
        (!Number.isInteger(returning) || returning < 0 || returning + fresh > n)
      )
        fail(
          'Confirmed new and returning counts cannot exceed the actual group size.',
          400,
        );
      const previous = await run<{ actual_group_size: number }>(
        'SELECT actual_group_size FROM ' +
          table +
          'checkins WHERE registration_id=$1',
        [r.id],
      );
      if (
        previous.length &&
        (previous[0].actual_group_size !== n || r.new_attendees !== fresh)
      )
        fail(
          'Use the verified attendance counts already recorded for this group.',
        );
      const receipt = String(b.receipt ?? '').trim();
      if (byCode && !/^[a-zA-Z0-9-]{1,40}$/.test(receipt))
        fail('Enter the venue check number.', 400);
      const tableRef = String(b.tableRef ?? '')
        .trim()
        .toUpperCase();
      if (byCode && r.dine_in && b.dineInVerified !== true)
        fail('Confirm dine-in before redemption.');
      if (byCode && r.one_per_table) {
        if (!/^[A-Z0-9-]{1,40}$/.test(tableRef))
          fail('Enter a venue table reference.', 400);
        const used = await run(
          `SELECT 1 FROM ${table}campaign_claims WHERE campaign=$1 AND event_start=$2 AND table_ref=$3`,
          [c.slug, r.event_start, tableRef],
        );
        if (used.length)
          fail('This table already redeemed an offer for this event.');
      }
      if (byCode && r.item_id) {
        const replacement = await chooseItem(c, run, b.itemId || r.item_id, r);
        if (replacement) {
          await saveItem(run, r.id, replacement);
          await audit(
            run,
            r.id,
            e.id,
            actor,
            'campaign_item_substituted',
            replacement.id,
          );
        }
      }
      await run(
        `INSERT INTO ${table}checkins(registration_id,checked_in_by,actual_group_size,reward_issued) VALUES($1,$2,$3,$4)
    ON CONFLICT(registration_id) DO UPDATE SET reward_issued=true WHERE EXCLUDED.reward_issued AND NOT ${table}checkins.reward_issued`,
        [r.id, actor, n, byCode],
      );
      if (byCode)
        await run(
          'UPDATE ' +
            table +
            "campaign_claims SET state='redeemed',decision_at=$2,receipt=$3,table_ref=$4 WHERE registration_id=$1",
          [r.id, now, receipt, r.one_per_table ? tableRef : null],
        );
      await run(
        'UPDATE ' +
          table +
          'campaign_claims SET new_attendees=coalesce(new_attendees,$2),household_history=coalesce(household_history,$3),returning_attendees=coalesce(returning_attendees,$4) WHERE registration_id=$1',
        [r.id, fresh, household, returning],
      );
      await message(run, r.id, 'attendance', e.id, end(e));
    }
    await audit(run, r.id, e.id, actor, 'campaign_' + action);
    return { ok: true };
  });
}
