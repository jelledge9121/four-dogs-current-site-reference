import type { APIRoute } from 'astro';
import { events } from '../../../data/events';
import { venues } from '../../../data/venues';
import { calendarNotFound, calendarResponse, calendarSaveable, calendarUnavailable, renderCalendar } from '../../../lib/public-calendar';
export const prerender = false;
export const GET: APIRoute = ({ params, request }) => {
  const event = events.find(e => e.id === params.id && calendarSaveable(e));
  if (!event || !venues.some(v => v.id === event.venueId && v.addressVerified)) return calendarNotFound();
  try {
    return calendarResponse(request, renderCalendar([event], venues, event.title), 'four-dogs-' + event.id + '.ics');
  } catch (err) {
    console.error('Single public event calendar generation failed', err);
    return calendarUnavailable();
  }
};
export const HEAD = GET;
