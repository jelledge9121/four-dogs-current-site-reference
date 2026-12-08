import { createHash } from 'node:crypto';
import type { Venue } from '../data/venues';
import { addDays, eventDescription, endIso, isPublic, localToday, phase, postponedNotice, SITE_URL, startIso, TIME_ZONE, type Event } from './event-system';

// Injected by Astro at build time from the checked-out source commit. Existing
// event timestamps remain the fallback for local development and isolated tests.
declare const __FDE_CALENDAR_BUILD_REVISION__: number;
const sourceRevision = typeof __FDE_CALENDAR_BUILD_REVISION__ === 'number' ? __FDE_CALENDAR_BUILD_REVISION__ : 0;
const REVISION_EPOCH = Date.UTC(2020, 0, 1);
const CANCEL_RETENTION_DAYS = 90;
const PAST_RETENTION_DAYS = 14;
export const ALL_CALENDAR = 'all';

export const calendarEligible = (e: Event) => isPublic(e) && !!e.startTime && !e.timeTba;
export const calendarSaveable = (e: Event, now = new Date()) => calendarEligible(e) && ['upcoming', 'live'].includes(phase(e, now));
const canceled = (e: Event) => e.status === 'cancelled' || e.status === 'postponed';
export const calendarUid = (e: Event) => encodeURIComponent(e.id) + '@4dogsentertainment.com';
export const calendarLanding = (scope: string) => '/calendar/' + encodeURIComponent(scope) + '/';
export const calendarFeed = (scope: string) => '/calendar/' + encodeURIComponent(scope) + '.ics';
export const eventCalendarFile = (id: string) => '/calendar/event/' + encodeURIComponent(id) + '.ics';
export const eventPublicUrl = (e: Event) => SITE_URL + '/events/' + e.slug + '/';
export const calendarTitle = (venue?: Venue) => venue ? 'Four Dogs at ' + venue.name : 'All Four Dogs public events';
export const calendarVenues = (events: Event[], venues: Venue[]) =>
  venues.filter(v => v.active && v.addressVerified && events.some(e => isPublic(e) && e.venueId === v.id))
    .sort((a, b) => a.name.localeCompare(b.name));

export function selectCalendarEvents(events: Event[], venues: Venue[], scope: string, now = new Date()) {
  const known = new Set(venues.filter(v => v.addressVerified).map(v => v.id));
  const today = localToday(now);
  const pastCutoff = addDays(today, -PAST_RETENTION_DAYS);
  const cancellationCutoff = addDays(today, -CANCEL_RETENTION_DAYS);
  const unique = new Map<string, Event>();
  for (const e of events) {
    if (!calendarEligible(e) || !known.has(e.venueId) || (scope !== ALL_CALENDAR && scope !== e.venueId)) continue;
    // A postponed occurrence without a new confirmed date withdraws the old slot.
    // Keep explicit cancellations with the same UID for polling subscribers.
    const lastDate = e.endDate || e.date;
    const recent = canceled(e)
      ? lastDate >= cancellationCutoff || localToday(new Date(e.lastUpdated)) >= cancellationCutoff
      : lastDate >= pastCutoff;
    if (!recent) continue;
    const prior = unique.get(e.id);
    if (!prior || Date.parse(e.lastUpdated) > Date.parse(prior.lastUpdated)) unique.set(e.id, e);
  }
  return [...unique.values()].sort((a, b) => Date.parse(startIso(a)) - Date.parse(startIso(b)) || a.id.localeCompare(b.id));
}

export function icalText(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}
// RFC 5545 folding is measured in UTF-8 octets, not JavaScript characters.
export function foldCalendarLine(line: string) {
  let out = '', current = '', size = 0;
  for (const char of line) {
    const bytes = Buffer.byteLength(char, 'utf8');
    if (size + bytes > 75) {
      out += current + '\r\n';
      current = ' ';
      size = 1;
    }
    current += char;
    size += bytes;
  }
  return out + current;
}
const utc = (value: string | number) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const address = (v: Venue) => [v.name, v.address, v.city + ', ' + v.state + ' ' + v.zip].join(', ');
export function calendarDescription(e: Event) {
  if (canceled(e)) {
    return [
      e.status === 'cancelled' ? 'This event is canceled.' : (postponedNotice(e) || 'This event is postponed. A replacement date has not been confirmed.'),
      'Check the official event page for updates: ' + eventPublicUrl(e),
    ].join('\n\n');
  }
  const admission = e.admission.verified && e.admission.kind !== 'unknown'
    ? e.admission.note || (e.admission.kind === 'free' ? 'Free admission.' : e.admission.currency + ' ' + e.admission.price)
    : e.admission.note || 'Admission: check the official event page.';
  return [
    e.theme && e.theme !== e.title ? 'Theme: ' + e.theme : '',
    eventDescription(e),
    e.status === 'rescheduled' ? 'This event has been rescheduled.' : '',
    !e.endTime ? 'End time has not been confirmed.' : '',
    e.admission.soldOut ? 'Sold out. ' + admission : admission,
    e.instructions,
    e.registrationUrl && !e.admission.soldOut ? (e.registrationForm ? 'Register for Free: ' : 'Registration or tickets: ') + e.registrationUrl : '',
    'Event details and any RSVP: ' + eventPublicUrl(e),
    e.registrationForm ? 'Register your group in advance on the Four Dogs event page.' : 'Saving this event does not register you, purchase a ticket, or reserve a table. Check the event page before attending.',
  ].filter(Boolean).join('\n\n');
}
export function calendarRevision(e: Event, revision = sourceRevision) {
  const ms = Math.max(Date.parse(e.lastUpdated), revision * 1000);
  // Seconds since 2020 fit the RFC's signed 32-bit integer through 2088.
  return { stamp: utc(ms), sequence: Math.max(0, Math.min(2147483647, Math.floor((ms - REVISION_EPOCH) / 1000))) };
}
export function calendarComponent(e: Event, venue: Venue, revision = sourceRevision) {
  if (!calendarEligible(e) || !venue.addressVerified || e.venueId !== venue.id) return [];
  const rev = calendarRevision(e, revision);
  const summary = e.status === 'cancelled' ? 'Canceled: ' + e.title : e.status === 'postponed' ? 'Postponed: ' + e.title : e.title;
  const end = endIso(e);
  return [
    'BEGIN:VEVENT',
    'UID:' + calendarUid(e),
    'DTSTAMP:' + rev.stamp,
    'LAST-MODIFIED:' + rev.stamp,
    'SEQUENCE:' + rev.sequence,
    // UTC encodes the exact Eastern instant (including fall-back ambiguity and
    // overnight transitions) without requiring a potentially stale VTIMEZONE.
    'DTSTART:' + utc(startIso(e)),
    ...(end ? ['DTEND:' + utc(end)] : []),
    'SUMMARY:' + icalText(summary),
    'LOCATION:' + icalText(address(venue)),
    'DESCRIPTION:' + icalText(calendarDescription(e)),
    'URL:' + eventPublicUrl(e),
    'STATUS:' + (canceled(e) ? 'CANCELLED' : 'CONFIRMED'),
    ...(canceled(e) ? ['TRANSP:TRANSPARENT'] : []),
    'END:VEVENT',
  ];
}

export function renderCalendar(events: Event[], venues: Venue[], title: string, revision = sourceRevision) {
  const byId = new Map(venues.map(v => [v.id, v]));
  const unique = new Map<string, Event>();
  for (const e of events) {
    if (!calendarEligible(e)) continue;
    const v = byId.get(e.venueId);
    if (!v?.addressVerified) continue;
    const old = unique.get(e.id);
    if (!old || Date.parse(e.lastUpdated) > Date.parse(old.lastUpdated)) unique.set(e.id, e);
  }
  const components = [...unique.values()].flatMap(e => calendarComponent(e, byId.get(e.venueId)!, revision));
  // No fake event for an empty or retired calendar. A minimal fixed UTC
  // VTIMEZONE supplies a valid calendar component even when there are no VEVENTs.
  const empty = ['BEGIN:VTIMEZONE','TZID:Etc/UTC','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:+0000','TZOFFSETTO:+0000','TZNAME:UTC','END:STANDARD','END:VTIMEZONE'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Four Dogs Entertainment//Public Event Calendar//EN',
    'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + icalText(title), 'X-WR-TIMEZONE:' + TIME_ZONE,
    ...(components.length ? components : empty), 'END:VCALENDAR'].map(foldCalendarLine).join('\r\n') + '\r\n';
}
export function calendarResponse(request: Request, content: string, filename?: string) {
  const etag = '"' + createHash('sha256').update(content).digest('hex') + '"';
  const headers = new Headers({
    'Content-Type': 'text/calendar; charset=utf-8',
    'Cache-Control': 'public, max-age=300, s-maxage=300, stale-if-error=3600',
    'ETag': etag,
    'X-Content-Type-Options': 'nosniff',
  });
  if (filename) headers.set('Content-Disposition', 'attachment; filename="' + filename.replace(/[^a-zA-Z0-9._-]/g, '-') + '"');
  const matches = request.headers.get('If-None-Match')?.split(',').some(tag => tag.trim() === '*' || tag.trim().replace(/^W\//, '') === etag);
  return new Response(matches || request.method === 'HEAD' ? null : content, { status: matches ? 304 : 200, headers });
}
export const calendarUnavailable = () => new Response('Calendar temporarily unavailable. Please try again later.', {
  status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' },
});
export const calendarNotFound = () => new Response('Calendar not found.', {
  status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
});
// Google event composer is an optional convenience only when both times are
// confirmed. All occurrences have the documented .ics import alternative.
export function googleEventLink(e: Event, v: Venue) {
  const end = endIso(e);
  if (!calendarEligible(e) || canceled(e) || !end) return undefined;
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: utc(startIso(e)) + '/' + utc(end),
    details: calendarDescription(e), location: address(v), ctz: TIME_ZONE }).toString();
  return url.href;
}
