import type { APIRoute } from 'astro';
import { events } from '../../data/events';
import { venues } from '../../data/venues';
import { ALL_CALENDAR, calendarNotFound, calendarResponse, calendarTitle, calendarUnavailable, renderCalendar, selectCalendarEvents } from '../../lib/public-calendar';
export const prerender = false;
export const GET: APIRoute = ({ params, request }) => {
  const scope = params.scope;
  const venue = venues.find(v => v.id === scope && v.addressVerified);
  if (!scope || (scope !== ALL_CALENDAR && !venue)) return calendarNotFound();
  try {
    return calendarResponse(request, renderCalendar(selectCalendarEvents(events, venues, scope), venues, calendarTitle(venue)));
  } catch (err) {
    console.error('Public calendar generation failed', err);
    return calendarUnavailable();
  }
};
export const HEAD = GET;
