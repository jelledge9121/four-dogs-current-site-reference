# Existing production deployment

As of December 1, 2026, this repository is the active public website at https://4dogsentertainment.com, on the existing Netlify project `e2e1025a-7ba7-41d0-8ed4-4d7625b81101`. Main is the production source. No replacement project, DNS change, environment-variable update or data migration was created for consolidation.

PR #51 merged dependency remediation and approved booking recovery/photo changes into `2dfdaa4c569f9d7655f1251095e61da0c139982c`; Netlify deploy `6b0ec6570519d64e79936f56` published that exact commit. Included drafts #49 and #50 are merged. Required hosted run [46651706932](https://github.com/jelledge9121/four-dogs-current-site-reference/actions/runs/46651706932) passed isolated PostgreSQL persistence/concurrency tests, production build, static/compiled SSR QA, responsive/calendar/registration checks and rendered comparisons. Security exposure and remaining moderate packaging-tool findings are in [dependency-security.md](dependency-security.md).

Use the existing production Git integration after an authorized, accepted PR. Verify Netlify's deployed `commit_ref` equals the approved main commit, then perform non-destructive live checks. A build alone is not live acceptance. Preview aliases must likewise match the reviewed head. Preserve production Forms, existing database, credentials, staff access, domains and integrations.

Run `npm ci`, then `npm run build` for local tests, type checks, compiled Netlify SSR, schema, links and assets. Responsive browser checks are `python scripts/qa-premium-browser.py`; registration availability/authentication is `python scripts/qa-registration-browser.py --allow-enabled` against an existing hosted target. Set `FOUR_DOGS_QA_URL` explicitly. Those read-only suites block mutations and analytics. Simulated booking submission tests in `qa-event-journey.py` require localhost and intercept every submission; never point them at production. No fabricated customer registration or live booking submission is part of acceptance. Actual mail delivery, payment, staff-authenticated check-in and external calendar-client subscription need their own authorized evidence.

Rollback reference before this release is main `c32a69691110e451b312c48515397aebef1dee38`, deploy `6b0e4a011cf8b7251ee771d6`. Revert/redeploy a bad code release through the same existing project, preserving data. No destructive schema change is introduced.

## Preserved original prelaunch procedure

The following describes the original unlaunched state and remains historical guidance, superseded by the production status above.

# Netlify deployment (future only)

## Safety boundary

Website 2.0 has **not** been deployed, connected, or used to modify DNS/the live domain. Review locally first. Do not create a second production site. When the owner approves launch, connect this repository/branch to the **existing Four Dogs Netlify project**.

## Safe preview now

1. Run `npm install`.
2. Run `npm run build` (builds `dist`; does not deploy).
3. Run `npm run preview` and review the printed localhost URL.
4. Optionally share a non-production artifact through the owner's approved review process, but do not run `netlify deploy --prod`.

## Approved future connection

In the existing Netlify project's Build & deploy settings, select this GitHub repository and approved production branch. Use base directory blank/repository root, build command `npm run build`, and publish directory `dist` (also recorded in `netlify.toml`). Preserve the existing production domain and form notifications. Before triggering production, compare environment variables, deploy contexts, redirects, headers, forms, analytics, DNS, and rollback deploy. Use a branch/deploy preview from the existing project for final QA. Only after written launch approval should the existing project publish Website 2.0.

## Exact deploy-preview command sequence (only after owner authorizes preview access)

A local Astro preview is the only zero-Netlify-change review method. If the owner later authorizes a Netlify Deploy Preview, first build locally, then target the **existing site ID** without changing Git integration or DNS:

```bash
npm ci
npm run build
npx netlify-cli deploy --dir=dist --site="$FOUR_DOGS_NETLIFY_SITE_ID" --alias=website-2-review
```

The command intentionally omits `--prod`; Netlify returns an isolated preview URL and does not replace the production deploy. Confirm the CLI output says “draft deploy” and that the URL is not `4dogsentertainment.com`. Never run `netlify deploy --prod`, never use `netlify sites:create`, and never change domain settings. If the site ID or authorization is unavailable, stop and use `npm run preview` locally.
