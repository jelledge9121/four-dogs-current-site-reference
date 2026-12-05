import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { addDays, localToday, type Event } from '../src/lib/event-system';
import { query, getDB } from '../src/lib/registration-db';
import {
  campaign,
  guestRecord,
  reserve,
  change,
  totals,
} from '../src/lib/campaign/store';
import { operations, report } from '../src/lib/campaign/operations';
import { matches, redemption, type Config } from '../src/lib/campaign/model';
import {
  deliver,
  content,
  refreshSchedule,
  drain,
} from '../src/lib/campaign/communications';
import { venueById } from '../src/data/venues';
const today = localToday(),
  venue = venueById('the-mill');
const cfg: Config = {
  title: 'Synthetic partner test',
  intro: 'Test fixture',
  headline: 'First visit offer',
  offer: 'Sample offer',
  cta: 'Claim offer',
  photo: '/images/hero.jpg',
  photoAlt: 'Game night',
  channel: 'test',
  utmSource: 'fixture',
  startDate: today,
  endDate: addDays(today, 14),
  weeks: 2,
  weekday: 0,
  time: '',
  mode: 'automatic',
  include: [],
  exclude: [],
  firstTime: true,
  releaseCanceled: true,
  releaseExpired: true,
  releaseNoShow: true,
  capacity: 2,
  unitCents: 300,
  adCents: 10000,
  verifiedAdCents: 10000,
  minimumCents: 1000,
  budgetCents: 10600,
  distribution: 200,
  manager: '',
  targets: {
    registrations: 4,
    attending: 2,
    newAttendees: 6,
    returns: 1,
    spendCents: 10600,
    acquisitionCents: 1800,
  },
};
const e: Event = {
  id: 'fixture-night',
  slug: 'fixture-night',
  title: 'Fixture game',
  theme: 'Test',
  date: today,
  startTime: '11:58 PM',
  endTime: '11:59 PM',
  venueId: venue.id,
  eventType: 'Trivia',
  shortDescription: 'test',
  description: 'test',
  image: '/images/hero.jpg',
  featured: false,
  status: 'scheduled',
  visibility: 'public',
  publicationStatus: 'published',
  lastUpdated: new Date().toISOString(),
  instructions: 'Test',
  admission: { kind: 'free', verified: true },
};
const e2 = { ...e, id: 'fixture-next', date: addDays(today, 1) },
  catalog = [e, e2];
const owner = { id: 'qa-owner', owner: true, events: [] };
test('campaign inclusion tracks publication, schedule, date boundaries and overrides', () => {
  const c = {
    slug: 'test',
    venue_id: venue.id,
    version: 1,
    status: 'draft' as const,
    config: cfg,
  };
  assert(matches(c, e, venue));
  for (const patch of [
    { status: 'postponed' },
    { status: 'cancelled' },
    { publicationStatus: 'draft' },
    { visibility: 'private' },
    { venueId: 'other' },
    { date: addDays(today, 16) },
    { admission: { soldOut: true } },
  ])
    assert.equal(matches(c, { ...e, ...patch } as Event, venue), false);
  assert(!matches({ ...c, config: { ...cfg, exclude: [e.id] } }, e, venue));
  assert(!matches({ ...c, config: { ...cfg, mode: 'selected' } }, e, venue));
  assert(
    matches(
      { ...c, config: { ...cfg, mode: 'selected', include: [e.id] } },
      e,
      venue,
    ),
  );
});
test(
  'native PostgreSQL campaign lifecycle, accounting and delivery isolation',
  { skip: process.env.FDE_CAMPAIGN_DB_TEST !== '1' },
  async (t) => {
    const url = new URL(process.env.FDE_REGISTRATION_DATABASE_URL || '');
    assert(
      ['localhost', '127.0.0.1'].includes(url.hostname) &&
        url.pathname === '/partner_campaign_test',
      'A dedicated loopback test database is required.',
    );
    process.env.FDE_SESSION_SECRET = randomUUID() + randomUUID();
    t.after(() => getDB().end({ timeout: 2 }));
    const migration = await getDB().reserve();
    for (const path of [
      'db/registration-schema.sql',
      'db/partner-campaigns.sql',
      'db/partner-campaign-items.sql',
      'db/partner-campaigns.sql',
      'db/partner-campaign-items.sql',
    ])
      await migration.unsafe(readFileSync(path, 'utf8')).simple();
    await migration.release();
    const slug = 'qa-' + randomUUID().slice(0, 8);
    let version = 0;
    const settings = (status: string, config = cfg) =>
      operations(
        {
          action: 'save',
          slug,
          venue_id: venue.id,
          status,
          version,
          config,
          ownerApproved: true,
          venueApproved: true,
        },
        owner,
        catalog,
      );
    const claim = (n: number, id = e.id, other = {}) =>
      reserve(
        slug,
        {
          name: 'Synthetic Guest ' + n,
          email: 'guest' + n + '-' + slug + '@example.invalid',
          groupSize: 3,
          eventId: id,
          firstTime: true,
          source: 'fixture',
          ...other,
        },
        catalog,
        'qa-' + n,
        randomUUID(),
      );
    await settings('draft');
    version++;
    await t.test(
      'inactive campaigns refuse claims and activation needs approvals',
      async () => {
        await assert.rejects(claim(1), /closed/);
        await assert.rejects(
          operations(
            {
              action: 'save',
              slug,
              version,
              status: 'active',
              config: cfg,
              venue_id: venue.id,
            },
            owner,
            catalog,
          ),
          /approval/,
        );
      },
    );
    await settings('active');
    version++;
    await t.test(
      'invalid forms, closed policy and canceled events are refused',
      async () => {
        await assert.rejects(claim(1, e.id, { groupSize: 0 }), /Group size/);
        await assert.rejects(
          claim(1, e.id, { firstTime: false }),
          /first-time/,
        );
        await query(
          'INSERT INTO fde_registration.event_policies(event_id,enabled,updated_by) VALUES($1,false,$2) ON CONFLICT(event_id) DO UPDATE SET enabled=false',
          [e.id, 'test'],
        );
        await assert.rejects(claim(1), /closed/);
        await query(
          'UPDATE fde_registration.event_policies SET enabled=true WHERE event_id=$1',
          [e.id],
        );
        await assert.rejects(
          reserve(
            slug,
            {
              name: 'Test group',
              email: 'a@example.invalid',
              groupSize: 2,
              eventId: e.id,
              firstTime: true,
            },
            [{ ...e, status: 'cancelled' }],
            'test',
            randomUUID(),
          ),
          /upcoming/,
        );
      },
    );
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, (_, i) => claim(i)),
    );
    const winners = results.flatMap((r) =>
      r.status === 'fulfilled' ? [r.value.manage] : [],
    );
    assert.equal(winners.length, 2);
    assert.equal((await totals(await campaign(slug))).available, 0);
    const [a, b] = winners;
    await t.test(
      'duplicate identity and full capacity fail while ordinary RSVP succeeds',
      async () => {
        const r = await guestRecord(a);
        await assert.rejects(
          claim(90, e2.id, { email: r.email }),
          /claimed|unavailable/,
        );
        const o = await claim(120, e2.id, { ordinary: true, firstTime: false });
        assert.equal((await guestRecord(o.manage)).state, 'ordinary');
      },
    );
    await t.test(
      'cancellation releases capacity and transfer preserves identity, liability and source',
      async () => {
        await change(b, 'cancel', '', catalog, randomUUID());
        assert.equal((await totals(await campaign(slug))).available, 1);
        const before = await guestRecord(a);
        await change(a, 'transfer', e2.id, catalog, randomUUID());
        const after = await guestRecord(a);
        assert.equal(after.event_id, e2.id);
        assert.equal(after.id, before.id);
        assert.equal(after.source, 'fixture');
        await change(a, 'transfer', e.id, catalog, randomUUID());
        await assert.rejects(
          claim(132, e2.id, { email: after.email }),
          /unavailable/,
        );
      },
    );
    await t.test(
      'assigned host can redeem once and financial and out-of-scope requests are denied',
      async () => {
        const host = { id: 'test-host', owner: false, events: [e.id] },
          r = await guestRecord(a);
        await assert.rejects(
          operations({ action: 'detail', slug }, host, catalog),
          /Owner/,
        );
        await assert.rejects(
          operations({ action: 'roster', eventId: e2.id }, host, catalog),
          /Assigned/,
        );
        const action = {
          action: 'redeem',
          slug,
          eventId: e.id,
          registrationId: r.id,
          code: redemption(a),
          receipt: 'QA-' + slug,
          actual: 4,
          newAttendees: 3,
          purchaseVerified: true,
        };
        await assert.rejects(
          operations({ ...action, code: 'INVALID' }, host, catalog),
          /matching/,
        );
        await assert.rejects(
          operations({ ...action, purchaseVerified: false }, host, catalog),
          /purchase/,
        );
        const concurrent = await Promise.allSettled([
          operations(action, host, catalog),
          operations(action, host, catalog),
        ]);
        assert.equal(
          concurrent.filter((r) => r.status === 'fulfilled').length,
          1,
        );
        await assert.rejects(
          change(a, 'cancel', '', catalog, randomUUID()),
          /closed/,
        );
        const data = await report(await campaign(slug));
        assert.equal(data.spent, 10300);
        assert.equal(data.actual, 4);
        assert.equal(data.acquired, 3);
        assert.equal(data.costPerAcquired, 3433.3333);
        assert.equal(data.redeemed, 1);
        const roster = (await operations(
          { action: 'roster', eventId: e.id },
          host,
          catalog,
        )) as Record<string, unknown>[];
        assert(
          !roster.some((r) => 'email' in r || 'code' in r || 'unit_cents' in r),
        );
      },
    );
    await t.test(
      'schedule notification is idempotent and failed sends preserve registration',
      async () => {
        const c = await claim(150, e2.id);
        const r = await guestRecord(c.manage);
        const changed = [e, { ...e2, status: 'postponed' as const }];
        await refreshSchedule(changed);
        await refreshSchedule(changed);
        const notices = await query(
          "SELECT 1 FROM fde_registration.campaign_messages WHERE registration_id=$1 AND kind='schedule'",
          [r.id],
        );
        assert.equal(notices.length, 1);
        process.env.FDE_EMAIL_FROM = 'qa@example.invalid';
        process.env.FDE_EMAIL_PROVIDER = 'resend';
        process.env.RESEND_API_KEY = 'test-only';
        const fake = async () => new Response('', { status: 422 });
        const job = {
          id: '1',
          registration_id: r.id,
          kind: 'confirmation',
          manage_code: c.manage,
          revision: e.id,
          attempts: 0,
        };
        assert.equal(await deliver(job, r, e2, venue, fake), 'failed');
        assert.equal(
          await deliver(job, r, e2, venue, async () => {
            throw Error();
          }),
          'review',
        );
        await query(
          "UPDATE fde_registration.campaign_messages SET state='failed',attempts=3 WHERE registration_id=$1 AND kind='confirmation'",
          [r.id],
        );
        const errors = (await operations(
          { action: 'delivery', slug },
          owner,
          catalog,
        )) as { id: string }[];
        await operations(
          {
            action: 'retry_delivery',
            slug,
            id: errors[0].id,
            confirmedUndelivered: true,
          },
          owner,
          catalog,
        );
        assert.equal((await guestRecord(c.manage)).state, 'reserved');
        assert.deepEqual(
          await drain(catalog, async () => {
            throw Error('must never send');
          }),
          { delivery: 'disabled' },
        );
      },
    );
    await t.test(
      'no-show, expiration and identifiable return use verified attendance',
      async () => {
        const row = await guestRecord(a),
          c = await campaign(slug),
          host = {
            id: 'host-fixture',
            owner: false,
            events: [e.id, 'fixture-repeat'],
          };
        await assert.rejects(
          operations(
            { action: 'no_show', slug, eventId: e.id, registrationId: row.id },
            host,
            catalog,
          ),
          /No-show/,
        );
        const other = { ...e, id: 'fixture-repeat' };
        await operations(
          { action: 'return', slug, eventId: other.id, email: row.email },
          host,
          [...catalog, other],
        );
        await operations(
          { action: 'return', slug, eventId: other.id, email: row.email },
          host,
          [...catalog, other],
        );
        assert.equal((await report(c)).returns, 1);
        const pending = await query<{ registration_id: string }>(
          "SELECT registration_id FROM fde_registration.campaign_claims WHERE campaign=$1 AND state='reserved'",
          [slug],
        );
        await query(
          "UPDATE fde_registration.campaign_claims SET schedule_changed=false,event_end=now()-interval '1 minute' WHERE registration_id=$1",
          [pending[0].registration_id],
        );
        await operations({ action: 'detail', slug }, owner, catalog);
        assert.equal((await report(c)).expired, 1);
        const past = { ...e2, date: addDays(today, -1) };
        await operations(
          {
            action: 'no_show',
            slug,
            eventId: e2.id,
            registrationId: pending[0].registration_id,
          },
          owner,
          [e, past],
        );
        assert.equal((await report(c)).no_shows, 1);
      },
    );
    await t.test(
      'expiration, optimistic edits, pause and reuse at a second venue',
      async () => {
        const expired = {
          ...cfg,
          startDate: addDays(today, -15),
          endDate: addDays(today, -1),
        };
        await settings('active', expired);
        version++;
        await assert.rejects(claim(210), /closed/);
        await settings('paused');
        version++;
        await assert.rejects(claim(211), /closed/);
        await assert.rejects(
          operations(
            {
              action: 'save',
              slug,
              version: 1,
              status: 'draft',
              config: cfg,
              venue_id: venue.id,
            },
            owner,
            catalog,
          ),
          /changed/,
        );
        await operations(
          {
            action: 'save',
            slug: slug + '-second',
            version: 0,
            status: 'draft',
            venue_id: 'wesco',
            config: cfg,
          },
          owner,
          catalog,
        );
        assert.equal((await campaign(slug + '-second')).venue_id, 'wesco');
      },
    );
    await t.test(
      'selectable items share capacity, snapshots and table redemption constraints',
      async () => {
        const itemSlug = slug + '-items';
        const makeItem = (
          id: string,
          retailCents: number,
          limit: number | null = null,
        ) => ({
          id,
          name: id,
          description: 'Fixture shareable',
          active: true,
          limit,
          retailCents,
          reimbursementCents: 500,
        });
        const config = {
          ...cfg,
          firstTime: false,
          capacity: 40,
          adCents: 10000,
          budgetCents: 30000,
          reimbursementBudgetCents: 20000,
          dineIn: true,
          onePerTable: true,
          items: [
            makeItem('item-one', 800, 1),
            makeItem('item-two', 800),
            makeItem('item-three', 600),
            makeItem('item-four', 800),
          ],
        };
        const save = (status: string, version: number, value = config) =>
          operations(
            {
              action: 'save',
              slug: itemSlug,
              venue_id: venue.id,
              status,
              version,
              config: value,
              ownerApproved: true,
              venueApproved: true,
            },
            owner,
            catalog,
          );
        const register = (
          n: number,
          itemId: string,
          eventId = e.id,
          extra = {},
        ) =>
          reserve(
            itemSlug,
            {
              name: 'Synthetic group ' + n,
              email: 'item-' + n + '-' + slug + '@example.invalid',
              groupSize: 3,
              eventId,
              itemId,
              householdConfirmed: true,
              ...extra,
            },
            catalog,
            'item-fixture-' + n,
            randomUUID(),
          );
        await save('draft', 0);
        await assert.rejects(register(0, 'item-one'), /closed/);
        await save('active', 1);
        await assert.rejects(
          register(0, 'item-one', e.id, { householdConfirmed: false }),
          /household/,
        );
        const a = await register(1, 'item-one');
        await assert.rejects(register(2, 'item-one'), /no longer available/);
        const b = await register(3, 'item-two');
        await assert.rejects(
          register(1, 'item-four', e2.id),
          /unavailable for this group/,
        );
        await change(a.manage, 'item', '', catalog, randomUUID(), 'item-three');
        const updated = await guestRecord(a.manage);
        assert.equal(updated.retail_cents, 600);
        const confirmation = content('confirmation', updated, e, venue);
        assert.match(confirmation.text, /item-three/);
        assert.match(confirmation.text, /One per household and table/);
        assert.match(confirmation.text, /Dine-in only/);
        await change(b.manage, 'transfer', e2.id, catalog, randomUUID());
        assert.equal((await guestRecord(b.manage)).item_id, 'item-two');
        await change(b.manage, 'transfer', e.id, catalog, randomUUID());
        const host = { id: 'fixture-host', owner: false, events: [e.id] };
        const redeem = (
          manage: string,
          receipt: string,
          tableRef: string,
          extra = {},
        ) =>
          operations(
            {
              action: 'redeem',
              slug: itemSlug,
              eventId: e.id,
              code: redemption(manage),
              receipt,
              tableRef,
              actual: 3,
              newAttendees: 1,
              returningAttendees: 1,
              householdHistory: 'returning',
              purchaseVerified: true,
              dineInVerified: true,
              ...extra,
            },
            host,
            catalog,
          );
        await assert.rejects(
          redeem(a.manage, 'check-a', 'table-1', { dineInVerified: false }),
          /dine-in/,
        );
        await redeem(a.manage, 'check-a', 'table-1', { itemId: 'item-four' });
        await assert.rejects(
          redeem(a.manage, 'check-repeat', 'table-2'),
          /already redeemed/,
        );
        await assert.rejects(
          change(a.manage, 'item', '', catalog, randomUUID(), 'item-two'),
          /closed/,
        );
        await assert.rejects(
          redeem(b.manage, 'check-b', 'TABLE-1'),
          /already redeemed/,
        );
        await redeem(b.manage, 'check-b', 'table-2');
        const attempts = await Promise.allSettled(
          Array.from({ length: 44 }, (_, index) =>
            register(
              index + 10,
              ['item-two', 'item-three', 'item-four'][index % 3],
              e2.id,
            ),
          ),
        );
        assert.equal(
          attempts.filter((result) => result.status === 'fulfilled').length,
          38,
        );
        const ledger = await totals(await campaign(itemSlug));
        assert.equal(ledger.slots, 40);
        assert.equal(ledger.cost, 1000);
        assert.equal(ledger.liability, 19000);
        assert.equal(ledger.available, 0);
        assert.equal(ledger.funds, 0);
        await assert.rejects(
          save('active', 2, { ...config, reimbursementBudgetCents: 19999 }),
          /commitments/,
        );
        const dashboard = await report(await campaign(itemSlug));
        assert.equal(dashboard.returning_households, 2);
        assert.equal(dashboard.returning_attendees, 2);
        assert.equal(dashboard.unknown_attendees, 2);
        const items = dashboard.itemResults as Array<{ retail_cents: number }>;
        assert.equal(
          items.reduce((n, item) => n + item.retail_cents, 0),
          1600,
        );
        const rows = (await operations(
          { action: 'roster', eventId: e.id },
          host,
          catalog,
        )) as any[];
        assert(
          rows.some(
            (row) => row.item_name === 'item-four' && row.state === 'redeemed',
          ),
        );
        assert(!JSON.stringify(rows).includes('reimbursementCents'));
      },
    );
  },
);
