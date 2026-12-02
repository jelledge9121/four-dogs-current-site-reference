# Search and booking checks

Use the existing Search Console Domain property, `4dogsentertainment.com`. Keep its Google verification TXT record in Netlify DNS. Do not create another property for routine checks.

## After an event update or release

1. Run `npm run build`. This validates public records, chronology, Eastern time and DST, privacy exclusions, structured data, links, and static and server-rendered pages.
2. Verify the deploy preview in a browser. Check calendar filters, the affected event and venue pages, the booking form, and narrow layouts. Do not submit real inquiries from previews.
3. After release, run `python scripts/qa-production.py https://4dogsentertainment.com artifacts/production-qa.json`. This is a read-only check of every sitemap URL plus calendar filters, crawlability, schema, canonical URLs, and indexing directives. It does not prove Google indexing, email delivery, or browser compatibility.
4. Search Console → Sitemaps: use `https://4dogsentertainment.com/sitemap-index.xml`. Check acceptance and read status. Do not repeatedly submit duplicate sitemaps.
5. Inspect a changed public event in Search Console. Check Google's selected canonical and latest crawl. Use **Test live URL** before requesting indexing for important new or corrected pages. The URL Inspection API does not submit general indexing requests.
6. Test representative pages with Google's Rich Results Test. Keep unknown end times, performers, ticket availability, and sale dates omitted instead of inventing values to remove optional warnings.

## Weekly

Reconcile the next two weeks against owner-confirmed public schedules. Keep private bookings in the private calendar. Do not extend a recurring agreement beyond its confirmed end. Resolve review flags before publication. Check ticket and directions links. Use `docs/event-admin-guide.md` for editorial steps.

Check Netlify Forms for new verified booking submissions and the owner's notification inbox. For a delivery check, submit one clearly labeled QA inquiry using an owner-controlled email, no requested event date, and a reserved test phone number. Confirm both provider storage and recipient receipt. Identify QA records when reviewing inquiry totals. Do not publish submission data or send it to analytics.

## Thirty-day review: November 17, 2026

In the same Search Console property, compare the latest complete 28 days with the previous 28 days. Record the exact date ranges and reporting delay. Export clicks, impressions, CTR, queries, and pages. Filter pages containing `/events/` and inspect the new November pages separately from older service pages. Compare relevant local queries, not only branded searches. Check Page indexing and the Events enhancement report, then inspect any new technical exclusion or invalid Event item.

Compare the same measurements with the October 18 baseline retained in the operational handoff. Separate expected redirects, canonical alternatives, private pages, and confirmation pages from pages that should be indexed. Google may retain an older crawl until it revisits a page. Sitemap acceptance and valid schema do not guarantee indexing or ranking.

Search visibility, directions clicks, ticket clicks, inquiries, and physical attendance are different measures. The existing frontend action events need an existing analytics consumer before they become collected conversion data. Do not add a tracking vendor or claim attendance or booking growth from search impressions alone.

## Monthly booking and local search scorecard

Use complete days in America/New_York. For the November 23 release, compare October 24 through November 22 with November 24 through December 23. Exclude the deployment day. Record unavailable metrics as unavailable.

| Measure | Where to get it | Counting rule |
| --- | --- | --- |
| Nonbranded local organic clicks | Search Console Performance | Export available queries and landing pages. Group local service and event searches by city and intent. Exclude Four Dogs, 4 Dogs, and spelling variants. Keep anonymized queries outside the query-level comparison. |
| Accepted inquiries | Netlify Forms, booking | Count accepted submissions in the period. Separately flag duplicates, tests, spam, and inquiries the owner qualifies. Split by the submitted service, including Venue Entertainment, Wedding DJ / Entertainment, and Corporate Event. |
| Search-attributed inquiries | Netlify Forms, booking | Filter entry-channel to organic search. Group by entry-page and selected service. Keep the optional self-reported referral answer separate. The entry fields record the browser tab's landing context. Missing referrers, blocked storage, and cross-device visits limit attribution. |
| Organic conversion rate | Verified analytics destination | Divide organic sessions containing an accepted inquiry by organic sessions in the same period and property. Keep unavailable until both sides can be measured consistently. |
| Event discovery | Verified analytics destination | Count event detail, registration, and directions actions separately. Compare by landing page. Reconcile actual ticket sales or venue attendance separately where records exist. |
| Search health | Search Console, Google Rich Results Test, release QA | Record submitted sitemaps, eligible and indexed priority URLs, invalid Event items, optional warnings, and field Core Web Vitals where available. Inspect representative venue, wedding, corporate, and event URLs. |


The existing browser action handler sends accepted booking and calendar save, subscription-link and successful copy actions to the same-origin analytics endpoint. The endpoint forwards one allowlisted event per request through GA4 Measurement Protocol. The optional browser tag measures page views separately. See the GTM activation checks below before enabling it. The payload excludes URLs and form contents, uses an ephemeral page identifier, and honors supported browser privacy signals. Use Netlify Forms for authoritative booking counts.

### Configure and verify GA4

1. In the production web stream for `G-VH6V7S6QGT`, create a Measurement Protocol API secret. In Netlify, add it as `GA4_API_SECRET` with **Functions** scope and **Production** context only.
2. In the separate QA web stream for `G-Y449TX0P93`, create a Measurement Protocol API secret. In Netlify, add it as `GA4_PREVIEW_API_SECRET` with **Functions** scope and **Deploy Previews** context only. Both measurement IDs are set in code. Keep secrets in Netlify and rebuild the preview after saving.
3. Open DebugView in the QA property. Download one individual calendar file and make one approved synthetic booking submission in the preview. Expand each `four_dogs_action` hit. Confirm a single `calendar_event_save_ics` and a single `booking_submission_accepted` with the expected `inquiry_type`. Cross-check the test booking in Netlify Forms. An HTTP success from Measurement Protocol alone does not confirm ingestion.


## November 30, 2026 growth baseline

The November 30 Search Console export covers Web search from August 29 through November 28, 2026, with no country or device filter in the export. Both archive copies contain identical CSV data. All nine query positions and all nine page impression and click counts in the brief match the source. The two Keyword Planner exports cover November 1, 2025 through October 31, 2026. The exports identify priority queries for Columbia and Lexington trivia, Music Bingo, and South Carolina corporate entertainment. It also names Events, the Columbia and Irmo–Chapin area pages, Music Bingo, the regional trivia guide, venue partnerships, private and corporate events, Weddings, and the Midlands private DJ page. Keep raw exports and the numerical baseline in the private measurement handoff. Record the export's exact reporting period, search type, country, device filters, and any other segmentation before using it for comparisons. Retain the original platform files in their private location.

- Use the regional trivia guide for discovery and the Columbia trivia-host page for commercial inquiries. Keep area pages broader than a single format and keep venue details tied to venue pages.
- Keep the Music Bingo service page for statewide discovery, format education and booking. City pages answer local attendance questions. Guides support first-time players and link to confirmed dates.
- Keep the regional corporate page centered on company events and the Midlands DJ page centered on private-party search. Wedding pages lead to the wedding portfolio and the wedding inquiry selection.
- Use Search Console's query filter with the Pages view to see which URLs receive impressions for overlapping queries. Separately exported query and page totals cannot show this overlap. Treat Keyword Planner volumes as rounded estimates, retain unknown geographic targeting, and use ads competition only as an advertising metric.

Before release, capture the latest fully reported 28 days as the matched-period baseline. Keep the November 30 three-month export for context. At 30, 60 and 90 days after release, compare the latest fully reported 28 days with that 28-day baseline using the same property, search type and filters. Save exact dates and annotate major schedule changes, holidays and release dates. Review clicks, impressions, CTR and average position by query group and priority URL. Compare accepted booking and registration counts separately with the provider records using the same period. Calendar action events measure a click, export or copied feed URL as labeled. A completed subscription in an external calendar app is not visible to the site. Use provider-confirmed counts for newsletter or Text Club sign-ups where available, and mark missing coverage as unavailable.

Official references: [Event structured data](https://developers.google.com/search/docs/appearance/structured-data/event), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), and [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

## GA4 closeout verification — December 1, 2026

This is analytics verification only; no SEO performance report or new measurement project was performed. PR #48 records one QA calendar action and one intercepted corporate booking acceptance, each producing one request/204. Its mocked Google-transport tests established exact parameters and destination separation. The owner observed QA debug activity but accepted the mobile limitation on individual parameter/count inspection. A 204 does not prove downstream reporting. Current source retains one `four_dogs_action` event, a strict action allowlist, enum-only `inquiry_type`, no submitted names/email/URLs, UUID4 client ID validation, a 512-byte request cap, same-origin/privacy checks, and denied advertising consent. Fresh mocked transport readback also passed four accepted actions and four rejected/privacy-suppressed scenarios without a request to Google. GTM remains off. Production `GA4_API_SECRET` and preview `GA4_PREVIEW_API_SECRET` remain secret and separately Functions/context scoped; no secret values were copied into evidence or source.

**Optional owner verification, not a release blocker:** open https://analytics.google.com/ and select the property whose Web stream measurement ID is **G-Y449TX0P93** (QA), not production **G-VH6V7S6QGT**. Use **Admin → Data display → DebugView**. The numeric property ID/name was not available to this review and is not invented. On https://deploy-preview-48--4dogsentertainment.netlify.app/events/ save one event's ICS once; expect one `four_dogs_action` with `action=calendar_event_save_ics`, `debug_mode=1`. Inspect the existing November 30 corporate acceptance event, where still retained, for `action=booking_submission_accepted` and `inquiry_type=corporate`; do not submit a live inquiry merely to recreate it. Success means the matching single event and individual parameters appear in QA, with no production event or personal details. Historical DebugView retention may make the original event unavailable. Request a guarded preview-only intercepted booking check only if that optional parameter evidence is still needed. Never enter API secrets in chat or send synthetic production analytics.

## GTM browser analytics activation

The December 2 audit found no live browser tag. The published container `GTM-5JT6RV77` included one Google tag for production `G-VH6V7S6QGT`, automatic Enhanced Measurement events (including forms and history changes), and automatic email, phone, and address collection. The website intentionally leaves the bootstrap off until the published configuration has been corrected and reviewed.

1. In [Google Tag Manager](https://tagmanager.google.com/), open `GTM-5JT6RV77`. Keep one Google tag with Tag ID `G-VH6V7S6QGT` and one initialization trigger restricted to HTTPS on `4dogsentertainment.com` and `www.4dogsentertainment.com`. Keep one page view per full page load. Remove any separate page-view tag, conversion/form/click tags that overlap the existing site analytics, and user-provided-data tags or variables. Turn off automatic user-provided-data detection in the Google tag settings.
2. In [Google Analytics](https://analytics.google.com/), open **Admin → Data streams → production Web stream** and confirm the measurement ID. Turn **Enhanced measurement** off to avoid automatic form, download, outbound-click, site-search, and history events. In the Google tag settings, verify user-provided data collection is off, review connected destinations, and keep email redaction enabled. Review created/modified and key events for any browser rule that recreates accepted inquiries or calendar events. Publish the reviewed GTM container before enabling the website switch.
3. In Netlify's existing site, set the build variable `FDE_BROWSER_ANALYTICS_ENABLED=true` in **Production** only after the Google settings have been verified and the owner approves activation. A production build is required. Build context and the browser hostname both restrict the loader. Deploy previews do not initialize a browser tag, including when the switch is present. The Netlify project currently exposes both existing Measurement Protocol secret keys to multiple contexts. Scope `GA4_API_SECRET` to Production and `GA4_PREVIEW_API_SECRET` to Deploy Previews, both Functions only. The endpoint already selects the destination and secret by hostname. Leave registration settings as they are.
4. After release, use Tag Assistant and GA4 DebugView to confirm one browser `page_view` from a clean production URL and no browser form, download, or duplicate conversion hit. Verify GPC and DNT suppression and check that the production stream stays quiet during preview tests. Inspect live event parameters before calling delivery verified. Use a guarded intercept for a synthetic inquiry so it cannot reach Netlify Forms or a production measurement stream.

The head bootstrap follows the [current Google web-container instructions](https://support.google.com/tagmanager/answer/14847097). It skips URLs containing query strings or fragments, sensitive and noindex pages, and GPC/DNT opt-outs. Its page location uses origin and pathname, its page referrer uses origin only, and advertising consent is denied. The website sends no custom events to GTM. Booking and venue acceptance plus calendar export and subscription actions retain the existing Measurement Protocol path. Other event actions retain their existing local signals. Christmas Lights Bingo retains its fixed-path Netlify metrics for eligible production traffic. These metrics are separate from GA4.
