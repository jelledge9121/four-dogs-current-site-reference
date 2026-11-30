# Public calendar subscriptions

## Architecture and workflow

The authoritative records remain src/data/events/*.json, src/data/series/*.json and src/data/venues.json, expanded and validated by src/lib/event-system.ts. No new data store, admin system, integration account, or manually maintained schedule exists. The existing publish operation updates all calendar routes with the same deployment. The calendar requires no new editorial fields or publication action.

- /calendar/ lists active venue records that have published public events; no hardcoded partner list.
- /calendar/{venue-id}/ and /calendar/{venue-id}.ics are permanent landing and subscription URLs. Retain the existing immutable venue ID and venue record when retiring a venue. The separate all scope is reserved.
- /calendar/all/ and /calendar/all.ics follow every eligible public event.
- /calendar/event/{event-id}.ics is a one-event attachment, not a subscription. A past, unconfirmed, canceled, private or draft occurrence cannot be newly downloaded.
- Save actions are secondary to existing registration, ticket and RSVP actions; full event links remain canonical.

Public, explicitly published occurrences with confirmed start times and verified venue addresses are eligible. Events with a TBA start remain on the website when published but are excluded from calendar feeds until their time is confirmed, rather than falsely displayed as all-day. An unknown end is omitted, not guessed. Some clients may choose their own display duration. The existing timezone helper resolves Eastern instants, including overnight and DST, serialized as UTC for iCalendar. No alarms, internal assignment fields, review notes or external-listing metadata are serialized. The official event page always contains current RSVP eligibility; external registration/ticket URLs already published in the event record are included when applicable.

## Changes and refresh

The immutable occurrence ID supplies the same UID even when its date or venue changes. All feeds use the same UID. DTSTAMP, LAST-MODIFIED and SEQUENCE use the later of the existing lastUpdated value and checked-out commit timestamp (automatically injected during Astro builds). A content ETag also changes for any actual representation change. The deployment timestamp may advance revision metadata for unchanged occurrences as well; normal publishing builds have Git metadata. If Git metadata is missing the existing event lastUpdated remains the fallback, so source-only venue changes still change the body and ETag but may not advance SEQUENCE. A rollback or two revisions with identical timestamp precision also require client reconciliation from the full snapshot.

The feed retains the last 14 days of timed events and retains explicit cancellations/postponements for 90 days after the occurrence or its most recent record update. The existing published cancellation workflow retains the ID and original slot. Postponed occurrences are marked CANCELLED for that old time until a replacement is confirmed; cancellation and postponement summaries are visible even if a client does not visually honor STATUS. Events with no confirmed future start, hard-deleted, withdrawn from public visibility, or moved to another venue are removed from the former full feed, with no private details emitted. A moved occurrence keeps the same UID in the all and destination feeds. Some third-party clients may retain removed entries or show canceled entries differently; a full snapshot cannot guarantee deletion on all clients. Do not delete a canceled record instead of using the existing status workflow. A discontinued venue's existing feed stays addressable while its venue record is retained; any still-published upcoming occurrence remains in it until the source is corrected or canceled. If all dates are gone, a valid empty calendar is served.

A five-minute HTTP cache and ETag permit conditional refresh; temporary rendering failures return 503 rather than an empty successful feed. Calendar providers choose their own polling schedule, which is not controlled by Four Dogs. Imported individual events do not sync. Clients can show duplicates if they subscribe to both a venue and the all feed because feeds are separate calendars; recommend one or the other. Feed URLs for actual campaigns must use https://4dogsentertainment.com after approval; nonproduction previews are not customer subscription destinations.

## Platform documentation

- Apple Calendar (iPhone/iPad/Mac): https://support.apple.com/en-us/102301
- Apple file import on Mac: https://support.apple.com/guide/calendar/icl1023/mac
- Google subscription from URL: https://support.google.com/calendar/answer/37100 (new subscriptions require a computer browser, not the mobile app).
- Google file import: https://support.google.com/calendar/answer/37118
- Outlook web subscribe vs upload: https://support.microsoft.com/en-us/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web (refresh can take more than 24 hours).
- iCalendar standard: https://www.rfc-editor.org/rfc/rfc5545

Google's optional event-composer link is a convenience, not a documented stable API; confirmed start AND end are required to use it. The documented ICS import is always available. Apple direct file handling varies by browser/device. Outlook one-event save uses file import; the subscription uses Subscribe from web. Native app/account tests are required before production certification; no test here claims subscription completion.

## Adoption and 60-day evaluation

The existing action-tracking.ts collector receives calendar_event_options_open, calendar_event_save_{apple,google,outlook,ics}, calendar_venue_landing_click, calendar_all_landing_click, calendar_{venue,all}_platform_{google,outlook}, calendar_{venue,all}_subscribe_{apple,google,outlook}, and calendar_{venue,all}_copy_attempt / copy_success, with the public venue/event ID (or all) as destination. No new cookies, personal information, tracking provider or network requests. The existing collector dispatches local events and forwards to dataLayer when present; a configured downstream collector is necessary for persistent reports. Clicks and copies are intent, not completed subscriptions or attendance. Feed requests are not subscriber counts.

Use a 60-day period after release; establish the prior 60-day baseline by comparable venue, weekday and format from existing host event performance reports. Review weekly: distinct event/venue calendar actions (not people), platform breakdown, copy success vs attempts, event detail/RSVP and ticket clicks using the existing instrumentation, and comparable actual attendance from host reports. Note seasonality, theme changes, cancellations and venue capacity. Use the second 30 days vs the first 30 as an additional adoption trend. Do not infer causal attendance changes or unique subscribers from click counts.

## Release checks

Run npm test, npm run build and the existing SSR and browser QA. Calendar unit fixtures cover publication, date changes, cancellation, postponement, venue moves, private/draft/review exclusion, dynamic venue eligibility, inactive/empty feeds, escaping and UTF-8 folding, DST, unknown end, duplicate UIDs, HTTP and transient failures. SSR checks verify actual routes, links and generated headers; browser smoke checks cover mobile/desktop controls and screenshots. Verify native Apple, Google and Outlook file and subscription behaviors with test accounts/devices, including subsequent published revisions, before release. No production deployment without owner approval.
