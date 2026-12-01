# Event registration and Charter 803 redemption

## Deployment configuration (historical activation procedure)

Production activation has been approved and the current public form is enabled. For a future environment, keep FDE_REGISTRATION_ENABLED unset until Joey approves activation. Use an isolated PostgreSQL database for preview and QA. Reusing another application's database requires separate owner approval, schema isolation and a compatibility review. Charter management must accept the redemption procedure before enabling an event promotion.

1. Back up the approved database and verify restoration in a separate test database. Use a migration credential with permission to create or alter only the fde_registration schema. Supply its connection URL as FDE_REGISTRATION_DATABASE_URL and run npm run setup-registration-db. This additive migration preserves older registrations and check-ins.
2. Use a separate runtime credential with schema USAGE and SELECT, INSERT, UPDATE and DELETE only on registration tables as required. Keep it outside source control. Review database transport encryption, provider backups, restore testing, log redaction for private confirmation URLs, and personal-data retention before activation. Delete aged rate_hits and purge expired registration data according to the owner's approved retention period.
3. Set FDE_REGISTRATION_DATABASE_URL, FDE_SESSION_SECRET (at least 32 random characters), FDE_OWNER_PASSWORD_HASH (see scripts/generate-registration-owner-hash.ts), and FDE_REGISTRATION_ENABLED=true in the approved environment only. Registration needs no mail provider.
4. Before launch, download a controlled CSV in Excel and Google Sheets, and verify the hosted deployment and existing ticket and booking links.

## Guests and forecasts

Use the RSVP link on the public calendar or an event page. Guests enter their name and expected party size, optionally a team name, then bookmark their private confirmation URL. The link permits changes and cancellation. The original browser can reopen the private page from the event-specific RSVP link while its cookie remains. A public name search cannot recover a private link. Paid events retain their separate ticket requirements. A group estimate does not reserve seats.

At /staff/owner/ select dates, venue and event type to compare groups, expected attendees and average size. Choose an event for daily registration counts and audited changes. Download CSV beside an event, or use the venue and all-registration downloads for the date range. Canceled records remain labeled in exports and contribute zero to the dashboard forecast. Redemption does not establish actual party size. Historical verified check-ins remain separate.

## Paper appetizer vouchers

The host issues one paper voucher per eligible active group. The owner can download the event CSV and use an event-specific list to mark each handoff once. Store the list privately. Eligibility is saved when the group registers. Only Charter 803 Wednesday Trivia and Music Bingo beginning December 2, 2026 qualify, before 4 PM Eastern on the event day. Paper redemption is tracked by the host. Digital scanning and token issuance are disabled for this release.

An event-specific browser identifier, keyed group fingerprint and serialized IP rate limits reduce repeat registrations. A determined guest changing browsers, network and identity can submit a second estimate. Shared devices or identical group details can also collide. Refer exceptions to the owner. Treat bookmarked confirmation links like credentials.

## Verification

Run npm run build for the website tests, Astro checks, production build and rendered-route regressions. Point FDE_REGISTRATION_DATABASE_URL at a disposable PostgreSQL database only, apply the schema, then run node --import tsx --test tests/registration-db.test.ts for persistence, concurrency and scanner authorization.

For active browser QA use an isolated enabled site on localhost over HTTPS with synthetic data. Set FDE_LOCAL_QA_URL and FDE_LOCAL_QA_OWNER_PASSWORD, install Playwright for Python and Chromium, and run python scripts/qa-registration-active.py from the repository root. It creates synthetic registrations in that disposable database. The test covers accountless registration, same-browser recovery, update/cancellation, CSV scopes and estimate reconciliation. It also verifies that scanner routes and digital token/redemption operations remain unavailable. It does not exercise a camera or QR rotation. The unavailable-state smoke test remains scripts/qa-registration-browser.py.

## Current Charter promotion and host checklist

The latest explicit promotion is **Justin Bieber & Friends Music Bingo, Wednesday December 2, 2026, 6:30 PM, Charter 803**: register **before 4 PM Eastern**, one complimentary **Bang Shrimp** per eligible registered group, distributed as a paper voucher. Registration does not reserve a table or guarantee seating/admission. Do not infer other appetizer choices or expand the promotion from the general Wednesday defaults. Owner event-specific cutoff instructions and the remaining production account action are consolidated in `website-maintenance.md`.

1. **Prepare:** obtain the private event CSV and paper Bang Shrimp vouchers; confirm the venue's existing accepted terms with the owner.
2. **Confirm:** match an active eligible group registered before 4 PM to that event's list. A canceled registration is not eligible.
3. **Issue:** hand the group one paper voucher on arrival. It is one per group, not one per attendee.
4. **Avoid duplicates:** mark the printed row once immediately. Keep the list private; do not photograph or publish it.
5. **Exceptions:** send late, canceled, duplicate or unlisted cases to the owner. Do not invent eligibility, table reservations or alternative appetizers.
6. **Report:** privately return aggregate issued/unclaimed counts and exceptions to the owner; securely retain/dispose of the list under the existing policy. No QR, scanner or digital redemption.

December 1 isolated verification: two native PostgreSQL tests passed, including persistence and atomic concurrency; active browser registration, private same-browser recovery, resizing, cancellation, forecast reconciliation and event/venue/date-range CSVs passed. A separate synthetic Charter test saved the December 2 4 PM cutoff through the actual owner UI, read it back publicly, rejected a duplicate with 409, and confirmed noindex/invalid private-link 404. These are disposable-database results, not a production policy change, backup-restoration drill or private customer-record inspection.
