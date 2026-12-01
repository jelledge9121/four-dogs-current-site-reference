# Dependency security review

Baseline is production commit `c32a696`. On December 1, 2026, npm audited the committed lockfiles against the same registry before and after remediation.

| Dependency graph | Before | After |
| --- | --- | --- |
| `npm audit --omit=dev` | 46 (1 critical, 27 high, 15 moderate, 3 low) | 10 moderate |
| `npm audit` | 52 (1 critical, 33 high, 15 moderate, 3 low) | 10 moderate |

These are npm package findings, which include parent packages affected by a transitive advisory. The production dependency graph also contains adapter build and local development tools. Six additional high findings appeared only in the baseline full graph. They traced to development and type-check tooling.

## Exposure and remediation

- Prioritized Astro because the public website uses server rendering, dynamic routes, and generated error pages. The baseline includes a critical image optimization advisory and high-severity SSR findings. The Netlify adapter delegates production image transforms to Netlify Image CDN. The generated allowlist has no remote image origins. The presence of the critical advisory in the dependency graph alone does not establish production reachability.
- Updated Astro to 7.4.13, the matching Netlify adapter to 8.2.14, sitemap to 3.7.6, and Sharp to 0.35.6. Sharp processes checked-in assets during build. The upgrade replaces the affected native library versions. Refreshed compatible transitive `fast-uri` and `glob` selections and moved the QA-only `tsx` pin to 4.23.15.
- Reused the dependency pair and compiled Netlify handler test approach from PR #41. Resolved dependencies from the current production manifest. Booking, calendar, campaign, analytics, and registration source all remain on the current baseline.
- The original ten remaining moderate findings trace to two advisories, in `glob` and `minimatch`, through Netlify's local-dev and deployment packaging tools. The inspected dependency paths use repository or build configuration patterns. No public handler feeds visitor input into these patterns. Patched releases require crossing the affected upstream major-version constraints. Retain the supported versions until the adapter's packaging stack takes compatible upgrades. Recheck on the next dependency review.

## Runtime

Netlify builds and GitHub CI target Node 24. Netlify derives the Functions runtime from the build version unless the project overrides it. Hosted verification covers compiled SSR, canonical URLs, booking, calendar, campaign pages, registration form availability, and the existing analytics endpoint. Production release requires owner approval.

[Netlify Functions runtime configuration](https://docs.netlify.com/build/functions/configuration/)

## Combined release verification (December 1)

The combined security and approved booking/gallery candidate builds successfully: 32 static pages and 256 compiled SSR requests, including 191 dynamic routes and 137 event schemas. Current registry audit reports nine moderate findings, zero high or critical findings; the remaining paths are the same Netlify packaging tools described above. Responsive, event-journey and registration fail-closed browser checks passed locally. Hosted PostgreSQL and exact-commit preview verification remain required before merge. Read-only browser suites now block mutations and analytics so release checks cannot create customer records or production analytics events. No registration schema or production data migration is introduced.

## Hosted release disposition

PR #51 and hosted run 46651706932 completed successfully; deploy 6b0ec6570519d64e79936f56 published exact main 2dfdaa4. Two native PostgreSQL tests passed. Forty rendered before/after attempts had zero preview or production-baseline capture failures. Live images decoded successfully (one Music Bingo and six venue images), independently confirming a test timing race rather than broken media. Browser acceptance now waits for image decode and actual calendar disclosure opening before retaining the original completion assertions. This documentation/QA follow-up changes no production application code or data.

Live seven-width public journeys passed after image decoding, and the separate read-only reviewer passed 53/53 production assertions. The managed computer refused the direct APIRequestContext connection for the staff status check; the guarded browser transport preserves all original 401/404/405 assertions and passed the production read-only registration suite at 375, 430 and 1280 pixels. Configured production public RSVP pages do not inherit the preview-only global noindex header; private staff and confirmation pages retain their own protection. No real registration or booking was submitted.

The first post-merge main run 46652892034 passed its tests/build/SSR but failed before browser launch because the local Astro dev server did not become available. No startup log had been retained, so the cause is not asserted from the passing preview. The same existing workflow now offers manual dispatch to replay its non-PR path, uses explicit loopback/foreground dev startup with cleanup, and reports startup diagnostics on failure. Its timeout is 25 minutes and token contents-read-only. This path requires an actual successful hosted rerun before closeout.

### Confirmed emulator cause and bounded correction

Hosted manual replay 46655009724 retained the Edge emulator connection failure. An exact local reproduction of its Deno command establishes the cause: Deno 2.9.8 exits 1 immediately with `unexpected argument --allow-scripts`, while the same command succeeds under 2.8.3. The unchanged actual emulator server also starts under 2.8.3. Existing `@netlify/edge-functions-dev` 2.0.11 is already the current registry release, so no compatible package update resolves it.

The existing CI workflow uses the adapter's bundled DenoBridge to prepare **Deno 2.8.3** only for the local emulator path, verifies the exact flag combination, and puts that binary on the job's PATH. This replaces its unbounded runtime selection; it adds no package dependency, application, paid API, production runtime change or disabled Edge feature. The preview and compiled production SSR paths remain intact. A successful hosted non-PR replay is required before merging this correction. Revisit the pin when the upstream emulator supports newer Deno.

## Final fresh audit — December 1, 2026

Both `npm audit --json` and `npm audit --omit=dev --json` now report **9 moderate, 0 high, 0 critical, 0 low**. This supersedes the original count of ten while preserving that historical result. No dependency was changed during closeout. The affected chain remains Netlify's adapter/local-dev/deploy packaging (`@netlify/dev`, functions-dev, zip-it-and-ship-it, archiver/readdir-glob, glob 13.0.7 and minimatch 10.2.6). The root glob 14.0.7 / minimatch 11.0.10 selections are already patched. Registry inspection found no compatible patched release within the affected glob 13 / minimatch 10 major constraints. Latest glob 15 is a major change; forcing it or accepting npm's adapter rollback is not justified. No visitor-controlled pattern reaches those packaging calls in the inspected handlers. Revisit when the supported parent stack adopts patched compatible dependencies, the advisory exposure changes, or a material runtime path is demonstrated.

The fresh production build includes the existing security/event/registration regression assertions and passes. Proposed text changes receive a scoped credential-pattern scan and full diff review; this is not a universal secret-detection certification. Temporary TLS keys, synthetic environment values, database files, customer records and generated downloads/media do not belong in the commit. No database schema change or new runtime dependency is introduced. The original source archives remain the media source of truth.
