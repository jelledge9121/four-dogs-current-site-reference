# FDOS public event feed contract repair

Candidate based on website production `178020a6e77aab1956536278adcea4a058cf8341`, observed December 11, 2026. The published Netlify deploy is `6b19f404b897580a31201d76`.

The website owns cleared public event facts. FDOS joins those facts using `eventId` and invalidates dependent work using `listingRevision`. The public-field privacy allowlist introduced by website #65 omitted that revision, causing the existing private FDOS importer to reject the full feed. Do not weaken FDOS's required-revision gate or fabricate a revision in the consumer.

This narrow repair exposes the existing opaque `sha256:` revision, already computed exclusively from public event and venue facts. Staff assignments, tracker notes, review notes, external-listing history and account data remain excluded. The revision remains stable after private tracker changes or a `lastUpdated` timestamp change, and changes when public facts change.

An event with an explicitly unconfirmed start carries `timeTba:true`, its verified calendar `date`, and a date-only `start`. No exact instant or end time is invented. FDOS must display that record as pending time, withhold time-dependent readiness/automation, and retain other valid occurrences. A date-only start without the explicit marker remains malformed.

No event records, staff assignments, database migrations, campaign features or customer communications change. This candidate is not deployed. Existing production remains unchanged pending combined integration verification and the release gates.

Verification: a focused test reproduced the missing revision before the repair. The existing website test suite passed 71 Node TypeScript tests and 17 browser/marketing/operations source tests after the repair. The production build passed with Node managed-proxy support enabled (`NODE_USE_ENV_PROXY=1`): 27 static pages, 230 dynamic routes, 162 event schemas and 307 rendered requests passed existing QA. The built feed returns 42 events and two updates with 44 valid revisions, including one explicitly pending-time occurrence. These local checks do not establish deployed acceptance.

Rollback: revert this source change and rebuild the existing website, retaining all database and registration records. An old website build without revisions causes FDOS to retain the prior verified snapshot and report unavailable source status; it must not erase operational records.
