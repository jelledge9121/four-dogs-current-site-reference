# Christmas Lights Bingo • 2026 verification

## Preserved prelaunch QA snapshot

**Historical release status: owner review.** The campaign is on a Netlify Deploy Preview from draft pull request 42. The sponsor approval flag is off. The public campaign URL on printed cards is the intended permanent address and will become available after approved publication.

| Area | Verification and result |
| --- | --- |
| Cards and pack | Opened all individual PDFs and the combined PDF. Independently extracted the text within each of the 25 grid cells on every page. Ten different arrangements; each contains the same 24 unique decoration labels and a center Doggone Free Space. The combined file contains ten pages matching the individual cards in order. |
| QR and print | Decoded all 30 QR instances from rendered individual PDFs, combined pages and phone images. All encode https://4dogsentertainment.com/christmas-bingo exactly. Portrait pages measure 612 × 792 points. The certificate is landscape US Letter. Rendered print output and margins reviewed. No physical printer or ink test was performed. |
| Website | Astro production build, existing tests, 41 static pages and 182 dynamic routes passed. Tested the hosted campaign at 360, 390, 768 and 1440 CSS pixels, checked horizontal fit, expanded the card picker and loaded the optional player. Reviewed mobile and desktop hero images. |
| Music | Updated playlist ID 6cbmJL5khKaKO1gIerz0Ub. Spotify identifies it as “Doggone Christmas Lights Bingo” by DJ Joey Elledge. The official player rendered at all four viewport sizes, with no autoplay. No Spotify account connection or playlist modification. |
| Native forms | Both exact year-specific forms were detected with honeypots. Completed a phone-width browser submission on each and reached its matching branded receipt. Confirmed private records on both forms. Synthetic entries triggered spam filtering; manually verified a marked test in each queue. Confirmed administrator notification emails for both. All test records are prelaunch and marked preview=yes; exclude from publication and drawing. |
| Spam, dates and rules | A filled honeypot on the hosted route returned HTTP 422. Tested the final millisecond of December 24 Eastern and the first millisecond of December 25, including the server guard and CSV timestamp filter. Production holds entries until approved. Native storage may still accept direct posts to another site path; receipt timestamps and the private eligibility review control drawing eligibility. |
| Newsletter | Confirmed unchecked-by-default consent and preview exclusion. Tested omitted consent, affirmative consent and suppressed preview cases with a mocked provider. No production subscriber was created. Real MailerLite group membership, confirmation policy and unsubscribe behavior require a private credential, the intended group ID and a consenting test mailbox before release. |
| Guest privacy | No child data, addresses, photo uploads or public submission feed. The browser sends fixed analytics actions with credentials omitted and no referrer. Native forms store submitted data privately and the existing administrator email rule receives a copy. Keep exports and mailbox copies within the approved retention policy. |
| Analytics | Hosted browser downloads emitted card-pack, card-01-pdf, card-01-png and certificate metrics. Landing source and player-open endpoints also returned 204. Forms records are authoritative for verified submissions. MailerLite group reporting is authoritative for unique active subscribers. |
| Community guide and events | Checked Saluda Shoals dates, vehicle format and tiered prices against ICRC. Checked free Swan Lake Fantasy of Lights, dates and access information against the City of Sumter. The events section uses the existing published calendar and filters out past or non-scheduled events. No event records were edited. |
| Administration | Tested the CSV helper with on-time, late, preview and potential duplicate entries. Tested a random draw using three fabricated IDs. No actual entrants or prizes were drawn. |
| Account | Confirmed native form detection and existing all-form administrator notification. The authenticated team uses credit-based Pro. Native Forms are free and unlimited under this plan. Other hosting usage can consume team credits. No plan changes were made. |

## Release decisions
- Select the gift-card venue and redemption terms. Confirm each merchandise item, quantity and value, number of winners and prize order.
- Approve sponsor and household wording, winner response and alternate process, retention period and final rules. The guest preview uses the same seasonal entry states as the public page. Prize planning stays in the administrator workflow.
- Configure the existing MailerLite newsletter group and complete one real, consenting subscription test.
- Approve the preview and the production release explicitly. Recheck the permanent route, QR destination and hostname-specific conditions after that authorized release.

## References
- ICRC: https://www.icrc.net/event/holiday-lights-river-1
- City of Sumter: https://www.sumtersc.gov/tourism/things-do/festivals-events/fantasy-lights
- Netlify Forms: https://docs.netlify.com/manage/forms/usage-and-billing/

## Production closeout — December 1, 2026

The preceding preview report and decisions are historical. Production is now owner-approved and open, with `rulesApproved: true`. The current annual configuration remains the governing website source: free participation, South Carolina adults 18+, one household entry, last allowed minute December 24 at 11:59 PM Eastern (first excluded instant December 25 at 05:00 UTC), drawing December 26, announced $25 partner-venue gift card. No extra prize, venue, quantity or commercial commitment was introduced. Owner promotional wording was checked without publishing private correspondence.

Four new native-module regression tests pass: entry-window boundaries; required eligibility/completion and honeypot; unchecked/preview/ineligible/late consent suppression; affirmative-consent retry payload and safe provider failure. Provider requests are mocked: the same email/group upsert is replayed with no forced subscription status, logs exclude contact/token data, and a missing configuration or provider 503 throws. This establishes handler behavior, not actual MailerLite deduplication or group membership.

Existing Netlify Forms metadata confirms both year-specific forms. Historical marked QA entry/recommendation administrator notifications were reopened and confirmed. No new participant record was submitted or exported. Fresh read-only production review confirms the campaign rules and optional newsletter consent. Browser error/retry checks intercept the form POST; a 503 or wrong receipt must retain data and show recovery text, while only the matching receipt permits confirmation. These checks do not establish a new stored submission.

MailerLite credentials and official group ID remain absent. Entry storage is independent of the subsequent newsletter webhook, so consent is retained privately even when sync fails. Owner configuration and one consenting-mailbox verification remain required; instructions are consolidated in `website-maintenance.md`. Review native Verified and Spam records and private exports for drawing; household deduplication remains a human eligibility decision. Metrics count requests/actions, not unique households or completed play. Prior PDF-cell, QR and print-layout evidence remains valid because campaign art/generator/rules were not changed. No physical printer or live drawing was tested.
