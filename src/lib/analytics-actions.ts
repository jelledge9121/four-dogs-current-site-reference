export const bookingAccepted = 'booking_submission_accepted';
export const inquiryTypes = ['wedding', 'corporate', 'private', 'venue'];
const calendarAction = /^calendar_(?:event_save_(?:apple|google|outlook|ics)|(?:venue|all)_(?:subscribe_(?:apple|google|outlook)|copy_success))$/;

// Fixed names only. Destinations and form values never enter the server payload.
const engagementActions = new Set([
  'partner_campaign_visit','partner_campaign_view','partner_campaign_select','partner_campaign_start','partner_campaign_complete',
  'venue_partnership_cta', 'venue_partnership_inquiry_attempt',
  'booking_submission_attempt', 'booking_form_open', 'booking_page_view',
  'event_details', 'event_detail_view', 'registration_click', 'rsvp_click',
  'directions_click', 'attendance_action', 'social_outbound_click',
  'text_club_open', 'text_club_sms_click', 'newsletter_opt_in_selected',
  'calendar_event_options_open', 'calendar_venue_landing_click',
]);

export function isAnalyticsAction(action: unknown): action is string {
  return typeof action === 'string' && (action === bookingAccepted || calendarAction.test(action) || engagementActions.has(action));
}
