# Analytics action inventory

All actions use the existing `four_dogs_action` envelope. The client dispatches `fourdogs:action`; allowlisted actions POST to existing `/api/analytics/`. The server forwards only the fixed action name and, for accepted booking only, an enumerated inquiry_type. It never forwards destinations, email, name, phone, full URL, event ID or form fields. A random per-page UUID is not persisted. Existing DNT/GPC, same-origin, hostname, body size, production/preview property separation and server secret checks remain intact. No second analytics platform added.

| Action | Trigger and business purpose | Outcome level |
|---|---|---|
| venue_partnership_cta | Explicit partnership inquiry link click | Interest |
| booking_form_open | Other link to booking | Interest |
| booking_page_view | Booking form initializes | View |
| venue_partnership_inquiry_attempt | Venue service form submit event | Attempt |
| booking_submission_attempt | Other booking submit event | Attempt |
| booking_submission_accepted | Existing booking-accepted signal only after HTTP acceptance; inquiry_type venue/corporate/private/wedding where known | Accepted inquiry, not confirmed booking |
| event_details | Link click toward event detail | Navigation, not proof of view |
| event_detail_view | Event-detail hero rendered on loaded page | View |
| registration_click | Existing external ticket/registration link | Outbound, not purchase/RSVP completion |
| rsvp_click | Existing approved internal registration link | Attempt/navigation, not completion |
| directions_click | Explicit directions link | Navigation |
| attendance_action | Other external hero destination | Navigation |
| social_outbound_click | Facebook, Instagram or TikTok anchor | Navigation |
| text_club_open | Existing data-pack-open control | Intent |
| text_club_sms_click | Existing PACK SMS anchor | Opens message composer, not subscriber |
| newsletter_opt_in_selected | Existing optional checkbox becomes checked | Consent choice, not subscribed |
| calendar_event_options_open | Existing card/calendar options control | Intent |
| calendar_venue_landing_click | Venue schedule landing link | Intent |
| calendar_event_save_apple/google/outlook/ics | Existing calendar save control click | Handoff/download request, not installed event |
| calendar_venue/all_subscribe_apple/google/outlook | Existing venue/all subscription provider click | Handoff, not confirmed subscription |
| calendar_venue/all_copy_success | Existing successful clipboard signal | Copied, not subscribed |

The click handler uses one mutually exclusive branch per interaction; a calendar control returns before generic anchor tracking. Detail navigation and rendered detail views intentionally have distinct names. Booking success retains existing disabled/pending submission handling. No fabricated downstream conversion is inferred from outbound clicks.

Existing Christmas metric routes and action signals remain separate and unchanged: landing-channel, card PDFs/images, card-pack, certificate, Spotify/player, event/calendar, entry-received, recommendation-received. Newsletter service function logs `christmas_newsletter_active` only for an active provider response and otherwise `christmas_newsletter_sync_received`; this work does not turn either into a browser conversion.

Production GA4 `G-VH6V7S6QGT` and isolated preview `G-Y449TX0P93` remain the existing destinations. Owner should verify collector delivery in preview DebugView with authorized preview secrets. Browser QA blocks analytics and all non-read requests, so tests do not pollute live metrics. PR #57 adds GTM separately; reconcile action-tracking.ts before either subsequent merge to avoid duplicate collection.
