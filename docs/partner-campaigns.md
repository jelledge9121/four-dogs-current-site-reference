# Four Dogs Partner Campaigns

The website owns published event facts, campaign offer inventory and guest registrations. FDOS owns staff identity, accepted host assignments and verified CRM relationships. Both applications use their existing databases. No campaign calendar, new guest database or separate staff login is required.

## Repository audit

The deployed website corresponds to `f5df896` in this repository. The deployed operating workspace corresponds to `d6a2183` in the private Studio repository. Both Netlify production deployments reported ready on December 5, 2026. The public venue and regional pages, individual event listing, calendar subscription, archive, source catalog, release switches, analytics allowlists, database definitions, prior transactional email adapter, unpublished campaign route, staff workspace and assignment queries were reviewed. Database verification used disposable PostgreSQL and FDOS PGlite with the repositories’ schema files. Live customer tables and provider credentials were outside the verification.

| Existing capability | Campaign use |
|---|---|
| Astro public catalog, JSON occurrences and confirmed series | The campaign uses the same expanded records, stable event IDs, date/time routines, event images and publishing cycle. A source edit appears when the ordinary website release publishes it. |
| Venue database and approved media | Existing venue identity supplies the address, directions and calendar URL. Configurable photography and the supplied venue logo brand the page. |
| PostgreSQL registration schema | Campaigns write existing registrations, check-ins, email status and audit records. New tables hold settings, claim states, communication jobs, aggregate visits and verified returns. |
| Ordinary registration release | The source switch on the deployed commit disables ordinary public RSVP creation. Older registration documentation describes an earlier release. The switch remains unchanged. A campaign can accept an incentive-free group RSVP within its approved window. |
| Rewards and private CRM | Guests can open the existing Rewards experience. Staff verify campaign attendance in FDOS. Confirmed identity links use existing CRM parties and source identities. Rewards points and guest marketing consent have distinct ownership. |
| Mail and Text Club | Transactional mail uses the provider choices and configuration names from the earlier registration adapter. Newsletter requests use the existing MailerLite group without overriding subscriber status. SMS enrollment requires the guest to confirm through the existing Text Club. |
| Analytics | The public funnel uses the existing GA4 action endpoint with fixed event names. Private confirmations and guest forms exclude third-party tag loading. FDOS stores first-party aggregate metrics and the normalized source on each registration. Existing GTM behavior on other public pages is preserved. |
| FDOS permissions | Operations authenticates owners using the existing session. Host commands are scoped to accepted, current assignments. The website accepts private commands only from the configured server-side bridge. |

The implementation adds the configuration and ledger first, followed by guest registration and management, FDOS and host operations, then measurement and retention. Per-event inclusions override scheduling filters only within the selected venue, campaign dates, and public event availability. Explicit exclusions win. Paid events retain their existing ticket flow. All current catalog venues use Eastern time.

## Operation

`/mill/` is the stable pilot alias. Other campaigns use `/campaigns/{slug}/`. Slugs are immutable after creation. Within an enabled installation an inactive campaign redirects to its existing venue. A disabled module exposes no offer. Preview links expire after ten minutes and cannot issue a guest claim. Guest management links and single-use redemption codes are separate capabilities. A matching ordinary RSVP can be associated with proof from its existing browser cookie. Matching a name alone grants no access.

A campaign row lock serializes claims, refunds of promotional capacity, redemptions and settings edits. Spending room accounts for reserved liability and actual reimbursements. Checkout terms and reimbursement rates are captured on each claim. Actual attendance and first-time counts are entered separately. Checked-in and redeemed groups cannot cancel or transfer. Unused offers follow the configured release rules. The host records a venue check reference before reimbursement. Unknown email delivery outcomes await owner reconciliation. Avoid logging complete private confirmation URLs at the edge or in support tools.

## Installation and rollback

1. Build both feature branches. Use separate, isolated preview bindings for the website and FDOS. Point the website at the existing **registration** database for that environment. Preserve backups and verify a restore before a production migration.
2. With an approved migration credential, apply `db/partner-campaigns.sql` after the current `db/registration-schema.sql`. The campaign migration is explicitly applied, transactional and additive. The runtime requires DML on the campaign tables, sequence usage and its existing registration/check-in/audit permissions. Do not grant public database access. The private pilot defaults and owner runbook live in the FDOS branch.
3. Configure the website’s existing database connection and `FDE_SESSION_SECRET`. Use a high-entropy `FDE_CAMPAIGN_BRIDGE_KEY` shared only by these two servers and distinct across environments. FDOS also needs `FDE_CAMPAIGN_WEBSITE_ORIGIN`. The bridge uses a fixed configured origin, rejects redirects, and keeps credentials outside the browser. A nonproduction FDOS instance refuses known live campaign origins.
4. Set `FDE_PARTNER_CAMPAIGNS=true` only on the approved isolated preview. Leave customer delivery disabled. The public registration release switch is independent. Apply approved inactive seed data, then exercise a separate synthetic campaign. In a future approved production release, deploy the schema first, the website second and FDOS third. Keep the pilot in draft until the venue and owner approve dates and terms.
5. Authorize the existing transactional sender separately. Required names are `FDE_EMAIL_FROM`, `FDE_EMAIL_PROVIDER` and its existing provider credential. Newsletter consent sync uses `MAILERLITE_API_TOKEN` and `MAILERLITE_NEWSLETTER_GROUP_ID`. The scheduled job processes only approved production communication when `FDE_CAMPAIGN_SEND_APPROVED=true`. The scheduler also checks event changes and expiry. Inspect delivery exceptions under FDOS. A delivery timeout requires provider verification before a retry.
6. Roll back acquisition by pausing the campaign. Review outstanding reservations before disabling guest access or rolling back either application. Disable the send approval flag to stop outbound processing. Restore preceding application builds and preserve ledger, audit and queued messages for reconciliation. Never drop campaign tables or replay uncertain messages as part of application rollback.

## Tests

Run `npm ci` and `npm run build`. For native concurrency verification, use a disposable loopback PostgreSQL database named `partner_campaign_test`. Set `FDE_REGISTRATION_DATABASE_URL` to that database, set `FDE_CAMPAIGN_DB_TEST=1`, and run `node --import tsx --test tests/partner-campaigns.test.ts`. Run `tests/registration-db.test.ts` with the same disposable binding to exercise the existing ordinary registration tests. The campaign integration suite refuses non-loopback and other database names. Browser evidence and production approval gates are in the private FDOS release packet.
