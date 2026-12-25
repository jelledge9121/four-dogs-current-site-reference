export const bookingAccepted = 'booking_submission_accepted';
export const inquiryTypes = ['wedding', 'corporate', 'private', 'venue'];
const calendarAction = /^calendar_(?:event_save_(?:apple|google|outlook|ics)|(?:venue|all)_(?:subscribe_(?:apple|google|outlook)|copy_success))$/;

// Fixed names only. Destinations and form values never enter the server payload.
const engagementActions = new Set([
  'public_preregistration_accepted', 'public_registration_accepted',
  'wedding_banner_click', 'wedding_popup_view', 'wedding_popup_dismiss', 'wedding_popup_click',
  'wedding_payment_faq', 'wedding_payment_cta', 'wedding_payment_inquiry',
  'game_night_calendar_open', 'wedding_journey_open', 'private_corporate_journey_open',
  'venue_partnership_cta', 'venue_partnership_inquiry_attempt',
  'booking_form_start', 'booking_details_open', 'booking_validation_error', 'direct_email_click', 'calendar_view',
  'booking_submission_attempt', 'booking_form_open', 'booking_page_view',
  'friends_landing_view', 'friends_event_click', 'event_share_open', 'event_share_handoff', 'event_link_copied',
  'event_details', 'event_detail_view', 'registration_click', 'rsvp_click',
  'directions_click', 'attendance_action', 'social_outbound_click',
  'text_club_open', 'text_club_sms_click', 'newsletter_opt_in_selected',
  'calendar_event_options_open', 'calendar_venue_landing_click',
]);

export function isAnalyticsAction(action: unknown): action is string {
  return typeof action === 'string' && (action === bookingAccepted || calendarAction.test(action) || engagementActions.has(action));
}
