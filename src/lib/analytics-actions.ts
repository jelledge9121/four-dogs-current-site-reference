export const bookingAccepted = 'booking_submission_accepted';
export const inquiryTypes = ['wedding', 'corporate', 'private', 'venue'];
const calendarAction = /^calendar_(?:event_save_(?:apple|google|outlook|ics)|(?:venue|all)_(?:subscribe_(?:apple|google|outlook)|copy_success))$/;

export function isAnalyticsAction(action: unknown): action is string {
  return typeof action === 'string' && (action === bookingAccepted || calendarAction.test(action));
}
