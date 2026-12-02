# December 2, 2026 competitive audit implementation

Staged for owner review. No production release authorized.

## Verified baseline and protected scope

Repository: public `jelledge9121/four-dogs-current-site-reference`, default branch main. Fresh clone had no changes. Main and Netlify production both referenced `89b76dddab5943d17afab1be2454ca9a836cdf87` on December 2. Netlify site `e2e1025a-7ba7-41d0-8ed4-4d7625b81101`, published deploy `6b0f2340c52bf97e0a42c1a6`, Astro, Node 24, `npm run build`, publish `dist`. Working branch: `improvement/december-2026-competitive-audit`.

Open PR #57 stages Google Tag Manager and touches action-tracking.ts. This branch does not incorporate it. Reconcile that file before merging either branch after the other. No dependencies, secrets, environment settings, event catalog records, database migrations, form delivery, or registration policies changed. Asset restoration and generation follow the existing build scripts; generated assets are not added to this PR.

Audiences: players finding a dated event; venue decision-makers exploring recurring programming; organizers booking interactive entertainment. Reused the existing CSS theme, components, photographs and inquiry form. Public-cleared venue records and the event catalog remain authoritative for venue identity and dated programming. No new schedule database or geographic doorway pages.

## Findings register

| Finding | Page/component and evidence | Business impact | Fix/status | Verification |
|---|---|---|---|---|
| Misspelled Instagram account | site.ts contained `fourdogsentertaiment`; live corrected account returned 200 with account title `@fourdogsentertainment` | Lost social discovery | Corrected central URL, footer/home/schema consumers | Repository search and rendered link checks |
| Dead Meetup destination | Footer/home URL returned HTTP 200 but HTML title `Meetup \| Group not found` | Trust and navigation failure | Removed URL and links, including organization sameAs; no replacement invented | Live response inspected; source search clear |
| Other social links | Facebook returns 200 and redirects to Four Dogs Entertainment /61574086319373; TikTok returns 200 at existing handle | Preserve working channels | Retained | HTTP checks; signed-in account operation not tested |
| Internal analysis in venue proof | VenueProof h4: “Programming aim, inferred from the public schedule” | Weakens B2B credibility | Replaced speculative aims with factual format descriptions | SSR assertion rejects old text |
| Partnership process and calculator hard to find from sales page | Existing for-venues has responsibilities and review but no process/calculator link | Harder to evaluate and inquire | Added promotion support, community link, three-step inquiry process and calculator link | Rendered routing/CTA checks |
| Case examples embedded in component | Five approved photo/venue mappings in VenueProof | Harder to maintain evidence over time | Extracted typed venue-stories.ts; optional approved evidence fields with source/context for background, testimonial, attendance, returning customers, observations; no fabricated entries | Existing authentic photo tests; rendered examples use current venue records and catalog dates |
| Calculator could imply incremental profit; invalid negative values affected arithmetic | Gross includes every entered guest; native min did not constrain live arithmetic | Misleading planning result | Explicit estimate assumptions, all-guests basis and constant annualization; clamp invalid/negative inputs and percent over 100 | Browser arithmetic scenarios; no rate published |
| Private/corporate journey lacks practical inquiry guidance and format comparison links | services/[slug] existing private/corporate section | Unqualified or abandoned inquiries | Added audience-specific group/space/timing guidance, format links, verified Doggone Pricey mention and corporate CTA | Existing service routes/schema checks, browser inquiry preselection |
| Engagement dispatches absent from server allowlist | isAnalyticsAction only allowed accepted bookings and selected calendar actions | Cannot measure existing sales/player interactions in current server pipeline | Fixed-name engagement allowlist and discrete rendered detail view, text-club and consent-selection triggers | Contract tests, existing origin/privacy/body-size restrictions unchanged |
| Public contact email already corrected | site.ts uses joey@4dogsentertainment.com; no obsolete public bookings address found | Preserve form continuity | No further change | Repository search; booking form preserved |
| Aura already retired | active:false; venue page explicitly states four-date trial ended | Avoid implying recurring account | No change; past listings retained | SSR inactive/past-route checks |
| WesCo Tuesday external mismatch | wescobrewandbowl.com says “Trivia at 6:30 PM”; Four Dogs feed says 19:00 Eastern | Guests could arrive at wrong time | Four Dogs 7 PM preserved; external owner follow-up | Live feed and partner HTML compared |
| WesCo winter Thursday external mismatch | Venue homepage says karaoke 8:30 PM; Four Dogs December 3/10/17 Music Bingo at 7 PM | Conflicting format expectations | Existing Four Dogs winter notice and overrides preserved | Stable-ID regression test plus feed comparison |
| Legacy karaoke identifier | `wesco-thursday-karaoke-2026-2026-12-03` maps to Taylor Swift & Friends Music Bingo, new descriptive slug, correct format/time | Renaming could break RSVP/calendar associations | Stable ID deliberately retained; no integrity defect found | Catalog contract test and live feed; no database writes |
| Charter December 9 | Published feed title is Welcome Winter Music Bingo at 6:30 PM; source agrees | Avoid propagating stale audit title | Preserved | Catalog assertion; external promotional surfaces not comprehensively available |
| Partner coverage/regions | B2B examples include all five established partners; Fountain Inn already has regional, venue and service pages | Upstate discovery | Added Fountain Inn cross-link to venue sales page; retained existing regional URLs | Existing sitemap/canonical/internal-link QA |
| Newsletter and SMS | Existing Christmas entry opt-in syncs through submission-created to MailerLite; text club uses PACK to 833-631-5496 | Retention | Existing flows preserved; no new general newsletter URL invented | Consent/SMS source review; live signup/message intentionally not sent |
| Registration exclusion | loadRegistrationPolicies returns null without configured backend; Matchmas postponed | Prevent accidental activation | No activation or policy changes | Existing registration/postponement/calendar tests |

## Owner follow-up and limits

Ask WesCo to correct Tuesday start time and winter Thursday programming on its own website. No partner has been contacted. Charter December 9 promotional graphics/social posts should be checked against the canonical Welcome Winter Music Bingo listing before reuse. No external listings were edited.

No verified venue attendance, return-visit metrics, revenue or new owner testimonials were available. The reusable structure accepts approved public evidence but omits empty fields. Existing Charter owner and Angela Angus reviews remain intact. Post-event reporting is not newly promised. Public page facts are not proof of host acceptance or production-pack readiness; this was a website audit, not a dispatch audit.

Prior four-model reports were not separately supplied; the user brief supplied the consolidated findings. Each implemented defect was rechecked against current source/live output. No new pricing, fixed group limits, durations, space measurements or equipment promises added.

## Rollback

Before release, close this PR or revert its feature commits. After any separately approved production merge, revert the merged change through the normal reviewed PR process and verify the previous known-good site. No data migration or environment rollback is needed. Preserve event IDs, calendar feeds and native booking form fields.
