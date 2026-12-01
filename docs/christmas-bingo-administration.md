# The Doggone Christmas Lights Bingo Challenge
## Inaugural 2026 edition • Administrator guide

### Before opening entries
1. Finalize the grand-prize venue, gift-card redemption conditions, merchandise items, quantities and approximate retail values. Confirm how many winners there will be, prize order, response window, alternates and fulfillment.
2. Review the full rules, sponsor contact and mailing details, definition of a household, retention period and any South Carolina promotion requirements with your reviewer. The confirmed eligibility is South Carolina residency and age 18 or older. Review any partner alcohol-related redemption terms without narrowing entry eligibility. Rules should allow families to play entirely on free neighborhood streets.
3. Enter approved terms in the annual configuration and rules section, confirm that public copy lists only the prizes the sponsor has chosen to announce, then enable rulesApproved. Preview and approve the exact version before merging. Downloads remain available outside the entry window.
4. In the existing Netlify project, set MAILERLITE_API_TOKEN and MAILERLITE_NEWSLETTER_GROUP_ID as private Functions-scoped variables for the official Four Dogs newsletter group. Keep secrets out of Git, browsers, screenshots and form fields. Verify one consenting mailbox end to end, one unchecked example, and existing unsubscribe handling. A successful API response with an inactive status is not a new active subscriber.
5. In Netlify Forms, confirm both year-specific forms and honeypots, the team’s administrator notification, test delivery in the designated inbox, and CSV export. The two forms are separate from booking. Identify QA cases by preview=yes, their QA names and prelaunch timestamps.

### December operations
- Review both Verified and Spam views. Legitimate test entries were filtered as spam. Confirm suspicious entries individually. Never publish a raw export, private address, submitter name, email or backend identifier.
- For a recommendation, verify with the public organizer or a direct permission record. Confirm 2026 dates, local hours, cost, visit format and access limitations. For residential displays, use general areas unless the resident directly authorizes public disclosure. Keep the evidence and permissions private. Publish only approved visitor-facing facts with the source link, checked date and last display date. Add the row to the annual displays list, test the preview, then use the existing publishing process.
- Look at the verified entry and recommendation counts in Netlify Forms. Exclude test entries when reporting. Check MailerLite active subscribers in the official group and reconcile against affirmative consent only. A checked box is consent, not proof an email was subscribed. Failed syncs remain identifiable through the private form export and failure logs. Retry only reviewed affirmative consent via the existing MailerLite account without overriding unsubscribed status.
- Netlify Observability can filter campaign request paths starting /christmas-bingo/metrics/. The remainder identifies landing source bucket, individual card and format, pack, certificate, Spotify link/player, calendar/event click, or browser-confirmed submission. Use the shortest available reporting interval that covers the campaign; export aggregate counts while logs remain available. Also check actual file requests under /downloads/christmas/2026/. These count requests and clicks, not distinct people, verified households or completed downloads. Browser blockers and repeated clicks affect totals. Keep IP addresses and raw request logs out of campaign reports. No name, email, city or free text is sent by the campaign measurement code.
- Credit-based Netlify Forms are free and unlimited. Website traffic, compute and production deployment can use team credits. No upgrade is part of this campaign.

### Close and draw
1. Close after the entire 11:59 PM Eastern minute on December 24. The first excluded instant is 2026-12-25T05:00:00Z. Opening time is 2026-12-01T05:00:00Z. Use Netlify receipt time, regardless of any device clock or confirmation screen. The landing page and free downloads stay available.
2. On December 26, download the verified submissions CSV for doggone-christmas-bingo-entry-2026. Check the spam queue first. Retain the unedited export privately with owner-only access. Process CSV as text to avoid spreadsheet formula execution.
3. Run the private review helper with a CSV and a new output path. The report references source rows and flags time, required fields, preview data and possible duplicates. Resolve all holds. Review explicit QA cases, impossible email addresses, suspected fraud, duplicate emails and matching name/city combinations. Confirm a household match when necessary; two households may share a name or email. Keep the earliest valid entry for a confirmed duplicate household under the approved rules. Never eliminate an entry based on newsletter choice. The form intentionally collects no residential address, so automatic household deduplication is impossible.
4. Assign a single anonymous ID such as H-001 to each approved household. Store the private ID-to-submission ledger separately. Freeze the final list, one ID per line, and the approved prize order before drawing. Two staff members may witness. Run the draw once with the approved number of winners and a new private audit path. The script securely shuffles the pool, records the input hash, produces distinct winners and an ordered reserve list, and refuses to overwrite its output. No live drawing has been performed.
5. Contact selected adults privately at the submitted email address, following the approved response and redemption terms. Log the prize, contact attempts, eligibility check, acceptance, fulfillment date and proof of delivery. Use alternates in recorded order only as allowed by the final rules. No winner contact list belongs in the site or public repository. Follow the approved retention schedule for export, backups and mailbox copies.

Private command examples (run from the source root):

    python3 scripts/christmas/review.py /private/entries.csv /private/review.csv
    python3 scripts/christmas/draw.py /private/approved-ids.txt WINNER_COUNT /private/draw-audit.json

### Next December
Copy src/data/christmas/2026.json to the new edition, reset approvals and update the single import in src/data/christmas/active.mjs. Pass --edition YEAR to the CSV review tool. Update edition-specific rules, date copy, art, receipt and event filter. Keep the production URL so old QR codes continue to work. Keep old annual JSON files. The build regenerates downloads for every saved edition. Archive the final approved rules and branded art before switching editions. Never rename existing Netlify Forms or combine years. Regenerate and verify all PDFs, images, QR codes, confirmations, deadline boundaries, analytics and the public playlist before approval.

### References
- Netlify Forms setup: https://docs.netlify.com/manage/forms/setup/
- Submission review and export: https://docs.netlify.com/manage/forms/submissions/
- Notification settings: https://docs.netlify.com/manage/forms/notifications/
- Forms billing: https://docs.netlify.com/manage/forms/usage-and-billing/
- MailerLite subscriber API: https://developers.mailerlite.com/api/subscribers
- South Carolina Code, licensed-premises promotions: https://www.scstatehouse.gov/code/t61c004

## Current operating disposition — December 1, 2026

The campaign is already approved and publicly open; the earlier “Before opening entries” section is retained as setup history, not a request to reopen approved rules. Preserve the configured free campaign and announced prize. Owner account actions (missing newsletter configuration and consenting-mailbox confirmation) are consolidated in `website-maintenance.md`. Native entry storage remains operational independently of newsletter sync. Both year-specific form notifications have genuine labeled prelaunch QA delivery evidence; no new live entry or enrollment was created during closeout. Existing CSV review and anonymous drawing helpers are the operating tools; no dashboard is needed. Continue manual household/Spam review and record the approved prize order privately before the December 26 draw. Never treat newsletter consent as an eligibility condition.
