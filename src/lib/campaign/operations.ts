import { previewKey } from './preview';
import QRCode from 'qrcode';
import { query, inTransaction } from '../registration-db';
import { venues } from '../../data/venues';
import { addDays, isPublic, type Event } from '../event-system';
import {
  campaign,
  totals,
  audit,
  hostAction,
  table,
  eligibleList,
  settleExpired,
} from './store';
import {
  campaignUrl,
  fail,
  matches,
  slugPattern,
  validateConfig,
  type Config,
  type Campaign,
} from './model';

export async function report(c: Campaign, catalog: Event[] = []) {
  const [counts] = await query<any>(
    `SELECT count(*)::int registrations,count(distinct x.identity_key)::int households,count(distinct x.identity_key) FILTER(WHERE h.registration_id IS NOT NULL)::int attending_households,count(*) FILTER(WHERE r.cancelled_at IS NULL)::int active_groups,
 coalesce(sum(r.group_size) FILTER(WHERE r.cancelled_at IS NULL),0)::int anticipated,count(h.registration_id)::int attending,
 coalesce(sum(h.actual_group_size),0)::int actual,coalesce(sum(x.new_attendees),0)::int acquired,
 coalesce(sum(x.returning_attendees),0)::int returning_attendees,
 count(*) FILTER(WHERE x.state='redeemed')::int redeemed,count(*) FILTER(WHERE x.state='reserved')::int reserved,
 count(*) FILTER(WHERE x.state='canceled')::int canceled,count(*) FILTER(WHERE x.state='no_show')::int no_shows,
 count(*) FILTER(WHERE x.state='expired')::int expired,count(*) FILTER(WHERE x.offer<>'')::int claims,
 count(*) FILTER(WHERE x.newsletter)::int newsletter,count(*) FILTER(WHERE x.sms)::int sms,
 sum(x.verified_sales_cents)::int verified_sales_cents FROM ${table}campaign_claims x JOIN ${table}registrations r ON r.id=x.registration_id
 LEFT JOIN ${table}checkins h ON h.registration_id=r.id WHERE x.campaign=$1`,
    [c.slug],
  );
  const itemResults = await query(
    `SELECT x.item_id, max(x.item_name) AS name,
      count(*)::int selections,
      count(*) FILTER (WHERE x.state='reserved')::int reserved,
      count(*) FILTER (WHERE x.state='redeemed')::int redeemed,
      coalesce(sum(x.retail_cents) FILTER (WHERE x.state='redeemed'),0)::int retail_cents,
      coalesce(sum(x.unit_cents) FILTER (WHERE x.state='redeemed'),0)::int reimbursement_cents
     FROM ${table}campaign_claims x WHERE x.campaign=$1 AND x.item_id IS NOT NULL GROUP BY x.item_id ORDER BY name`,
    [c.slug],
  );
  const [householdHistory] = await query(
    `SELECT count(*) FILTER (WHERE history='new')::int new_households,
      count(*) FILTER (WHERE history='returning')::int returning_households,
      count(*) FILTER (WHERE history='unknown')::int unknown_households
     FROM (SELECT DISTINCT ON (x.identity_key) coalesce(x.household_history,'unknown') AS history
       FROM ${table}campaign_claims x JOIN ${table}checkins h USING(registration_id)
       WHERE x.campaign=$1 ORDER BY x.identity_key,h.checked_in_at,x.registration_id) first_visit`,
    [c.slug],
  );
  const [returns] = await query<{ n: number }>(
    `SELECT count(DISTINCT v.identity_key)::int n FROM ${table}campaign_returns v JOIN LATERAL
 (SELECT min(h.checked_in_at) AS first_at FROM ${table}campaign_claims x JOIN ${table}checkins h ON h.registration_id=x.registration_id WHERE x.campaign=v.campaign AND x.identity_key=v.identity_key) f ON true
 WHERE v.campaign=$1 AND v.verified_at BETWEEN f.first_at AND f.first_at + interval '30 days'`,
    [c.slug],
  );
  const weekly = await query(
    "SELECT date_trunc('week',x.event_start AT TIME ZONE 'America/New_York')::date week,count(*)::int groups,coalesce(sum(h.actual_group_size),0)::int people FROM " +
      table +
      'campaign_claims x JOIN ' +
      table +
      'checkins h USING(registration_id) WHERE x.campaign=$1 GROUP BY 1 ORDER BY 1',
    [c.slug],
  );
  const traffic = await query<any>(
    'SELECT metric,source,sum(total)::int n FROM ' +
      table +
      'campaign_metrics WHERE campaign=$1 GROUP BY metric,source',
    [c.slug],
  );
  const visits = traffic
    .filter((r) => r.metric === 'visit')
    .reduce((s, r) => s + r.n, 0);
  const ledger = await totals(c);
  const spent = (c.config.verifiedAdCents ?? 0) + ledger.cost;
  const ratio = (n: number, d: number) =>
    d ? Math.round((n / d) * 10000) / 10000 : null;
  const from = c.config.startDate,
    endDay = c.config.endDate;
  let baseline: {
    from: string;
    through: string;
    observed: number;
    people: number;
  } | null = null;
  if (from && endDay) {
    const duration =
      Math.round((Date.parse(endDay) - Date.parse(from)) / 86400000) + 1;
    const baselineFrom = addDays(from, -duration),
      through = addDays(from, -1);
    const criteria = {
      ...c,
      config: {
        ...c.config,
        startDate: baselineFrom,
        endDate: through,
        include: [],
        exclude: [],
      },
    };
    const v = venues.find((v) => v.id === c.venue_id);
    if (v && c.config.mode === 'automatic') {
      const ids = catalog
        .filter((e) => matches(criteria, e, v))
        .map((e) => e.id);
      const [history] = await query<{ observed: number; people: number }>(
        `SELECT count(distinct r.event_id)::int observed,coalesce(sum(h.actual_group_size),0)::int people FROM ${table}registrations r JOIN ${table}checkins h ON h.registration_id=r.id WHERE r.event_id=ANY($1::text[])`,
        [ids],
      );
      if (history.observed)
        baseline = { from: baselineFrom, through, ...history };
    }
  }
  return {
    baseline,
    itemResults,
    ...householdHistory,
    unknown_attendees:
      counts.actual - counts.acquired - counts.returning_attendees,
    ...counts,
    ...ledger,
    visits,
    traffic,
    weekly,
    returns: returns.n,
    spent,
    registrationRate: ratio(counts.registrations, visits),
    attendanceRate: ratio(counts.attending, counts.registrations),
    redemptionRate: ratio(counts.redeemed, counts.claims),
    costPerRegistration: ratio(spent, counts.registrations),
    costPerGroup: ratio(spent, counts.attending_households),
    costPerAcquired: ratio(spent, counts.acquired),
    repeatRate: ratio(returns.n, counts.attending_households),
    utilization: ratio(spent, c.config.budgetCents),
  };
}
export async function operations(
  b: any,
  actor: { id: string; owner: boolean; events: string[] },
  catalog: Event[],
) {
  const eventId = String(b.eventId || '');
  if (
    [
      'venue_campaigns',
      'roster',
      'attend',
      'redeem',
      'return',
      'no_show',
    ].includes(b.action)
  ) {
    if (!actor.owner && !actor.events.includes(eventId))
      fail('Assigned event access required.', 403);
    if (b.action === 'venue_campaigns') {
      const e = catalog.find((e) => e.id === eventId && isPublic(e));
      if (!e) return [];
      return query(
        "SELECT slug,config->>'title' AS title FROM " +
          table +
          "campaigns WHERE venue_id=$1 AND status<>'draft' ORDER BY slug",
        [e.venueId],
      );
    }
    if (b.action !== 'roster') return hostAction(b, actor.id, catalog);
    return query(
      `SELECT r.id,r.name,r.group_size,x.campaign,x.state,x.minimum_cents,x.offer,x.item_id,x.item_name,x.dine_in,x.one_per_table,x.household_history,x.returning_attendees,h.actual_group_size,x.new_attendees,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('id',i->>'id','name',i->>'name')),'[]'::jsonb)
       FROM jsonb_array_elements(coalesce(c.config->'items','[]'::jsonb)) i WHERE i->>'active'='true') AS item_options
   FROM ${table}registrations r JOIN ${table}campaign_claims x ON x.registration_id=r.id JOIN ${table}campaigns c ON c.slug=x.campaign LEFT JOIN ${table}checkins h ON h.registration_id=r.id
   WHERE r.event_id=$1 AND r.cancelled_at IS NULL ORDER BY r.name`,
      [eventId],
    );
  }
  if (!actor.owner) fail('Owner access required.', 403);
  if (b.action === 'list')
    return {
      campaigns: await query<Campaign>(
        'SELECT * FROM ' + table + 'campaigns ORDER BY slug',
      ),
      venues: venues
        .filter((v) => v.active)
        .map((v) => ({ id: v.id, name: v.name })),
      events: catalog.filter(isPublic).map((e) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        venue: e.venueId,
      })),
    };
  if (b.action === 'save') {
    const slug = String(b.slug);
    if (
      !slugPattern.test(slug) ||
      !venues.some((v) => v.active && v.id === b.venue_id)
    )
      fail('Choose a venue and valid campaign URL.', 400);
    if (!['draft', 'active', 'paused', 'archived'].includes(b.status))
      fail('Invalid status.', 400);
    const config = validateConfig(b.config as Config, b.status === 'active');
    if (
      [...config.include, ...config.exclude].some(
        (id) => !catalog.some((e) => e.id === id && e.venueId === b.venue_id),
      )
    )
      fail('Event must belong to this venue.', 400);
    return inTransaction(async (run) => {
      if (b.version === 0) {
        if (b.status !== 'draft') fail('Create campaigns as drafts.');
        await run(
          'INSERT INTO ' +
            table +
            'campaigns(slug,venue_id,config) VALUES($1,$2,$3::text::jsonb)',
          [slug, b.venue_id, JSON.stringify(config)],
        );
      } else {
        const prior = await campaign(slug, run, true);
        if (prior.version !== b.version)
          fail('This campaign changed. Reload before saving.');
        const ledger = await totals(prior, run);
        if (
          (b.venue_id !== prior.venue_id &&
            (
              await run(
                'SELECT 1 FROM ' +
                  table +
                  'campaign_claims WHERE campaign=$1 LIMIT 1',
                [slug],
              )
            ).length) ||
          config.capacity < ledger.slots ||
          (config.reimbursementBudgetCents ?? Infinity) <
            ledger.cost + ledger.liability ||
          config.budgetCents <
            Math.max(config.adCents, config.verifiedAdCents ?? 0) +
              ledger.cost +
              ledger.liability
        )
          fail('Existing commitments exceed these settings.');
        if (
          b.status === 'active' &&
          (prior.status !== 'active' ||
            JSON.stringify(prior.config) !== JSON.stringify(config)) &&
          (b.ownerApproved !== true || b.venueApproved !== true)
        )
          fail('Record owner and venue approval for these terms.');
        await run(
          'UPDATE ' +
            table +
            'campaigns SET config=$2::text::jsonb,venue_id=$3,status=$4,version=version+1 WHERE slug=$1',
          [slug, JSON.stringify(config), b.venue_id, b.status],
        );
      }
      await audit(
        run,
        null,
        null,
        actor.id,
        'campaign_settings',
        JSON.stringify({
          slug,
          status: b.status,
          ownerApproved: b.ownerApproved === true,
          venueApproved: b.venueApproved === true,
          config,
        }),
      );
      return { ok: true };
    });
  }
  const c = await campaign(String(b.slug));
  if (b.action === 'delivery')
    return query(
      `SELECT m.id,m.kind,m.state,m.attempts,m.due_at FROM ${table}campaign_messages m JOIN ${table}campaign_claims x USING(registration_id) WHERE x.campaign=$1 AND m.state IN ('failed','review') ORDER BY m.id DESC`,
      [c.slug],
    );
  if (b.action === 'retry_delivery') {
    if (b.confirmedUndelivered !== true)
      fail('Confirm the provider did not deliver this message.');
    return inTransaction(async (run) => {
      const rows = await run<any>(
        `UPDATE ${table}campaign_messages m SET state='pending',attempts=0,due_at=now() FROM ${table}campaign_claims x WHERE x.registration_id=m.registration_id AND x.campaign=$1 AND m.id=$2 AND m.state IN ('failed','review') RETURNING m.registration_id`,
        [c.slug, b.id],
      );
      if (!rows.length) fail('This message is no longer awaiting review.');
      await audit(
        run,
        rows[0].registration_id,
        null,
        actor.id,
        'campaign_message_retry',
        'Provider non-delivery verified',
      );
      return { ok: true };
    });
  }
  if (b.action === 'registrations')
    return query(
      `SELECT r.id,r.name,r.event_id,r.group_size,x.state,x.identity_key,x.item_name FROM ${table}campaign_claims x JOIN ${table}registrations r ON r.id=x.registration_id WHERE x.campaign=$1 ORDER BY r.created_at DESC`,
      [c.slug],
    );
  if (b.action === 'reconcile')
    return query(
      `SELECT r.event_id,x.receipt,x.decision_at,x.unit_cents,x.verified_sales_cents,x.item_name,x.retail_cents FROM ${table}campaign_claims x JOIN ${table}registrations r ON r.id=x.registration_id WHERE campaign=$1 AND state='redeemed' ORDER BY decision_at`,
      [c.slug],
    );
  if (b.action === 'sale') {
    if (!Number.isSafeInteger(b.cents) || b.cents < 0 || b.cents > 10000000)
      fail('Enter verified sale in cents.', 400);
    return inTransaction(async (run) => {
      const rows = await run<any>(
        `UPDATE ${table}campaign_claims x SET verified_sales_cents=$4 FROM ${table}registrations r WHERE r.id=x.registration_id AND x.campaign=$1 AND r.event_id=$2 AND x.receipt=$3 AND x.state='redeemed' RETURNING r.id`,
        [c.slug, eventId, b.receipt, b.cents],
      );
      if (rows.length !== 1) fail('Choose a unique reconciled check.');
      await audit(
        run,
        rows[0].id,
        eventId,
        actor.id,
        'venue_verified_sale',
        String(b.cents),
      );
      return { ok: true };
    });
  }
  if (b.action === 'detail') {
    await inTransaction(async (run) => {
      const locked = await campaign(c.slug, run, true);
      await settleExpired(locked, run, new Date());
    });
    return {
      campaign: c,
      report: await report(c, catalog),
      url: campaignUrl(c),
      qr: await QRCode.toDataURL(campaignUrl(c)),
      preview:
        '/register/campaign/preview/?slug=' +
        c.slug +
        '&key=' +
        previewKey(c.slug),
      eligible: (await eligibleList(c, catalog)).map((e) => e.id),
    };
  }
  return fail('Unknown campaign operation.', 400);
}
