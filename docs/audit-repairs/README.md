# December 6 audit implementation

Draft branch only. Do not merge or deploy production without Joey's separate approval.

## Baseline and protected records

Netlify project `4dogsentertainment` (`e2e1025a-7ba7-41d0-8ed4-4d7625b81101`) production deploy `6b162f4c8e144feca473749a` was ready/current when checked December 7. Its commit is `07c6d1937d225abb90d83e17eaba85af9dca389e`, also current origin/main at checkout. No intervening main work was overwritten. Repair register pages 9–12 and screenshot appendix pages 19–26 were read; repeated local reproductions are recorded below and in the linked evidence.

## Audit checklist 01–17

| Item | Change / disposition | Verification / limits |
|---|---|---|
| 01 WesCo | Preserved Disney Dec 8, MCU Dec 15, both 7 PM ET, stable slugs/IDs. Partner series remains wrong. | Business schedule and current Disney host sheet agree with website. Exact partner correction below. Regression locks titles/start/URL. |
| 02 Charter Dec 17 | Preserved 7–9:30 PM, ZIP29072, $15 advance/$20 door, existing ticket URL. | Confirmed business calendar end21:30 ET; Charter own address29072. Ticket Tailor still has body9 PM/ZIP29073. Website schema/feed/ICS derive same record. |
| 03 Pricey | Replaced vague premise with price-guessing explanation; unknown admission stays unknown. Added verified Charter phone/site on detail/profile and contact in syndicated instructions. | Current dated host guide confirms team price estimates; Charter own site confirms phone. Unknown event has no free Offer schema; regression checks export/contact. Admission decision pending. |
| 04 Wedding focus | Inset white/navy ring survives clipped figure; forced-colors fallback. | Keyboard before/after screenshots and four-width rendered check. |
| 05 Public exports | Explicit list of permitted fields for feed and listing JSON. Staff distribution serializer remains intact. | Fictional internal note reproduces prior leak; regression excludes notes/reconciliation/host/review metadata while preserving staff data. |
| 06 Discovery/mobile actions | Secondary calendar controls grouped in existing disclosure; Tonight/Tomorrow remain visible;320 home actions stacked. | Same390x844 row y822→639; title, venue/start visible. Home320 action bottom640→562. Filters/archive/cancellations/subscriptions retained. |
| 07 Tagline | Central deduplicated sign-off in standalone body/schema/public JSON/calendar copy, independent of footer. | Regression checks exact line once and preserves canceled/postponed notices. |
| 08 Joining | Upcoming verified-free generic instructions now distinguish game admission, host participation, venue seating and calendar save. | No new free claims; unknown Pricey and paid ticket terms retained. Catalog regression. |
| 09 Buyer logistics | Wedding coverage choices/planning sequence; corporate format example and quote inputs. Existing prefills/add-ons retained. | Approved repository material; no fixed hours, minimums or inclusions invented. See buyer evidence. |
| 10 SlickText | Removed unused remote tag. | No consumer in source; native SMS independently constructed. Consent/disclosures/privacy/sensitive-route policy retained and regression checked. |
| 11 Recovery | Shared branded404 body and SSR rewrite target, static fallback preserved. | Actual unknown marketing request returns404 HTML with Home/Find Events; adapter regression added. |
| 12 Register | Single disabled calendar fallback; private-link help only for supported states. Excluded route family from sitemap. | Actual unavailable route and sitemap regression; actual-template local fixtures pass for unavailable, active, existing RSVP and no-open states. |
| 13 Guides | Four guest guides show current filtered event cards/subscriptions with empty fallback; where-to-play heading corrected. | Request-time calendar source; stable URLs; no SEO consolidation. |
| 14 Performance | Film unchanged after measurement. | Six same-network fresh production traces separate TTFB/poster/video LCP; all final LCP1.996–2.272s. Field p75 unavailable. See performance evidence. |
| 15 Returning guest | Owner-approved newsletter form linked independently from footer/Rewards. | Read-only public form GET; no cadence invented. Rewards benefit/eligibility and external check-in title need owner/app changes. No signup/check-in made. |
| 16 Attribution | Removed unsupported decorative star claim; existing review sources/dates readable via shared component. | Verified existing Zola profile link retained. Deep links absent in approved records remain a source dependency. |
| 17 Corporate shift | Reserved actual1280x720 responsive photo dimensions. | Same delayed-image768x1024 reproduction414px before,0px after; lab CLS check in UI record. |

## Decisions and external corrections (copy-ready; nothing sent)

1. **WesCo website/recurring Tuesday listing and any paid creative:** “Tuesday, December 8, 2026: Disney Trivia at WesCo Brew & Bowl, 7:00 PM Eastern. Tuesday, December 15, 2026: MCU Trivia: Countdown to Doomsday at WesCo Brew & Bowl, 7:00 PM Eastern.” Replace Music Through the Decades/Best of the Year and6:30 PM for those dates. Preserve Four Dogs' existing shared event links.
2. **Ticket Tailor Dec17:** replace body time with “Thursday, December 17, 2026 · 7:00–9:30 PM Eastern.” Replace venue ZIP everywhere with “Charter 803 Bar & Grill, 269 Charter Oak Road, Lexington, SC 29072.” Retain “$15 in advance | $20 at the door”; retain existing ticket URL. Replace closing line with “Bring your people. We’ll bring the Doggone Good Time.”
3. **Doggone Pricey admission:** confirm the December10 game-admission charge, if any, and any required entry/reservation step. Until confirmed, public wording is “Admission has not been confirmed. Call Charter 803 at (803) 879-4945 before attending.”
4. **Business calendar Dec16 Charter only:** “Four Dogs Survey Showdown · Charter 803 Bar & Grill · Wednesday, December 16, 2026 · 6:30–8:30 PM Eastern.” Current business calendar retains Holiday Songs Music Bingo; website and latest dated Pricey guide support Survey Showdown. Preserve website URL `holiday-songs-music-bingo-charter-803-2026-12-16`, UID `charter-803-2026-12-16@4dogsentertainment.com`, and Boze’s separate7:30 PM Holiday Songs Music Bingo.
5. **Rewards/app and newsletter terms:** supply approved benefit, eligibility/redemption terms and newsletter cadence/unsubscribe wording before publishing those promises. Separate rewards app title correction: “Four Dogs Rewards Check-In | Four Dogs Entertainment”. Approved newsletter destination is preserved; its public form does not supply cadence/unsubscribe terms. Supply verified review deep links where desired; no attribution or business outcome invented.

## Evidence and sources

- [UI before/after captures](evidence/) and [UI verification](../../scripts/audit/verify-ui.cjs).
- [Performance and journeys](../audit-repair-2026-12-07/) and [buyer content](../audit-repairs-2026-12/buyer-content.md).
- [Routes/privacy/register evidence](../audit-repairs-2026-12-06/routes-privacy-registration.md).
- Public partner evidence: https://wescobrewandbowl.com/events/trivia/ ; https://charter803.com/ ; https://buytickets.at/fourdogsentertainmentllc/2535496 (read-only).
- Private production sources were read through connected Drive/Calendar. Only necessary public facts are repeated here; no question answers, internal notes or private bookings are copied into this public repository.

No production deployment, merge, external account edit, partner communication, live form submission, ticket purchase, text or enrollment was performed.

## Final verification

- Baseline existing tests passed before editing. Final `npm test` passed, including fictional-note, exact tagline, protected event identity and real registration-template fixtures.
- `NODE_USE_ENV_PROXY=1 npm run build` passed: 0 type errors, 0 warnings, 7 existing hints; production Netlify adapter built; static QA19 pages and SSR QA204 dynamic routes /137 Event schemas /264 rendered requests passed. A final `npm test` also passed after the isolated registration rendering fixture was added to the command.
- Four-width UI regression passed, including actual keyboard Tab focus and delayed photo measurement. Five journeys:113/113 browser assertions passed, with local booking503/200fixtures only. Buyer/guide/rewards20 rendered checks passed.
- `git diff --check` passed. Main re-fetched before commit and remained at the audited SHA.
- Scope remains draft review. External publisher corrections, unconfirmed admission and rewards/business terms remain open. No claim of full WCAG certification, physical-device coverage, field p75, partner publishing consistency or real conversion lift.
