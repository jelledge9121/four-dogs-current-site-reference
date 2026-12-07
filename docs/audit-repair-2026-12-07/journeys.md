# Rendered journey verification

Local Astro preview: `http://localhost:3000`. Chromium headless, actual DOM and rendered screenshots. No live form submissions, ticket purchases, SMS sends or rewards enrollment. External requests blocked in the journey harness. All POSTs blocked except explicitly fulfilled local booking fixtures. The production profiling run was separately read-only.

Command (uses the environment's existing Playwright):

```sh
PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright node scripts/audit-browser-journeys.mjs
```

Result: **113 / 113 checks passed**. Full assertion details are in `evidence/journey-results.json`. Captures are named `evidence/journey-{tonight,returning,owner,wedding,corporate}-{320,390,768,1440}.png`. The Astro development toolbar is hidden only in capture styling. Viewport heights were844px, except768px width used1024px height.

|Journey|What was exercised at all four widths|
|---|---|
|Tonight's guest|Tonight filter; truthful empty state with next matching event; default calendar first result; event detail; downloadable ICS; venue subscription; explicit SMS handoff and STOP disclosure; Escape dismissal|
|Returning guest|Rewards page renders without horizontal overflow; no enrollment action; missing external-app terms remain an owner decision|
|Restaurant owner|Venue partnership page; inquiry CTA carries `Venue Entertainment`; booking select preserves that value|
|Wedding couple|Wedding page; inquiry CTA carries `Wedding DJ / Entertainment`; booking select preserves that value|
|Corporate planner|Corporate service page; company inquiry CTA carries `Corporate Event`; booking select preserves that value|

The default390px calendar's first event title, venue and start time are inside the844px viewport; see their recorded bounding boxes and `evidence/default-calendar-390.png`. Tonight happened to have no confirmed events at the test's Eastern date, so its separate preserved empty-state fallback follows the explanatory text. The default calendar and Tonight are separate states.

Booking fixtures: a503 response retains fictional name/email and enables retry; a200 response navigates to the existing thank-you page, which states an inquiry does not confirm a booking. Each fixture intercepted exactly one POST. `fictional@example.invalid` was used; no message reached a server.

Film checks: normal mode plays muted and pauses via the existing button. Reduced-motion and simulated save-data each issue zero film requests and retain the loaded poster. Original film assets and original logo are preserved. These checks do not claim physical Safari behavior.

Visual inspection of actual captures confirmed readable wedding320px CTA and planning copy, corporate768px copy/photo, and mobile calendar grouping. Programmatic reflow checks passed on all20 journey renders. Focus-ring and delayed corporate-image before/after evidence are recorded separately by the UI repair checks. No independent participant usability study or real-user field-performance data was available.
