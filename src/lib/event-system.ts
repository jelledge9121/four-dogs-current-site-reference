import { Temporal } from '@js-temporal/polyfill';
import { createHash } from 'node:crypto';
import type { Venue } from '../data/venues';

export const TIME_ZONE = 'America/New_York';
export const SITE_URL = 'https://4dogsentertainment.com';
export const CATEGORIES = ['Trivia', 'Music Bingo', 'Karaoke', 'Survey Showdown', 'Are You Smarter Than a Barstool?', 'Comedy', 'Murder Mystery', 'Fundraisers', 'Community Events', 'Other Public Events'] as const;
export type EventStatus = 'scheduled' | 'cancelled' | 'postponed' | 'rescheduled';
export type Event = {
  id: string; slug: string; title: string; theme: string; date: string; startTime?: string; timeTba?: boolean;
  endTime?: string; endDate?: string; previousStartDate?: string; dstDisambiguation?: 'earlier' | 'later';
  venueId: string; eventType: string; secondaryCategories?: string[]; shortDescription: string;
  description: string; image: string; imageAlt?: string; featured: boolean; status: EventStatus;
  visibility: 'public' | 'private'; publicationStatus: 'draft' | 'review' | 'published';
  lastUpdated: string; statusNotice?: string; reviewReason?: string; instructions: string; registrationUrl?: string;
  registrationForm?: 'live-music-bingo-2026-12-17'; registrationLabel?: string; preRegistrationGiveaway?: boolean; ticketed?: boolean; facebookEventUrl?: string; assignedHost?: string;
  seoTitle?: string; metaDescription?: string; seriesId?: string; originalDate?: string;
  admission: { kind: 'unknown' | 'free' | 'paid'; soldOut?: boolean; verified?: boolean; price?: number; currency?: string; reviewNote?: string; note?: string };
  externalListings?: { platform: string; url?: string; status: string; checkedAt?: string; syncedRevision?: string; notes?: string }[];
};
// Full promotional copy is independent of site chrome and terse search metadata.
export const EVENT_TAGLINE = 'Bring your people. We’ll bring the Doggone Good Time.';
export function eventDescription(event: Pick<Event, 'description' | 'status'>) {
  // Operational notices must remain factual, without a promotional sign-off.
  if (event.status === 'cancelled' || event.status === 'postponed') return event.description;
  const body = event.description.replace(/Bring your people\. We[’']ll bring the Doggone Good Time\./g, '').trim();
  return `${body}\n\n${EVENT_TAGLINE}`;
}

export type Series = {
  id: string; confirmedFrom: string; confirmedThrough: string; weekday: number; intervalWeeks: number;
  template: Omit<Event, 'id' | 'slug' | 'date'>; excludedDates?: string[];
  overrides?: { originalDate: string; changes: Partial<Event> }[];
};
export type Catalog = { events: Event[]; series: Series[] };
export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const categorySlug = slugify;
export const isPublic = (event: Event) => event.visibility === 'public' && event.publicationStatus === 'published';
export const localToday = (now = new Date()) => Temporal.Instant.fromEpochMilliseconds(now.getTime()).toZonedDateTimeISO(TIME_ZONE).toPlainDate().toString();
export const addDays = (date: string, days: number) => Temporal.PlainDate.from(date).add({ days }).toString();

export function localDateTime(date: string, time: string, disambiguation: 'earlier' | 'later' | 'reject' = 'reject') {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time);
  if (!match || +match[1] < 1 || +match[1] > 12 || +match[2] > 59) throw new Error(`Invalid time: ${time}`);
  const hour = (+match[1] % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const day = Temporal.PlainDate.from(date);
  return Temporal.ZonedDateTime.from({ timeZone: TIME_ZONE, year: day.year, month: day.month, day: day.day, hour, minute: +match[2] }, { disambiguation });
}
export const startIso = (event: Event) => event.startTime ? localDateTime(event.date, event.startTime, event.dstDisambiguation).toString({ timeZoneName: 'never' }) : event.date;
export const endIso = (event: Event) => event.endTime ? localDateTime(event.endDate || event.date, event.endTime, event.dstDisambiguation).toString({ timeZoneName: 'never' }) : undefined;
const startMs = (event: Event) => localDateTime(event.date, event.startTime || '12:00 AM', event.dstDisambiguation).epochMilliseconds;
const endMs = (event: Event) => event.endTime ? localDateTime(event.endDate || event.date, event.endTime, event.dstDisambiguation).epochMilliseconds : localDateTime(addDays(event.date, 1), '12:00 AM').epochMilliseconds;
export function phase(event: Event, now = new Date()): 'upcoming' | 'live' | 'completed' | 'past-date' | 'cancelled' | 'postponed' {
  if (event.status === 'cancelled' || event.status === 'postponed') return event.status;
  if (now.getTime() >= endMs(event)) return event.endTime ? 'completed' : 'past-date';
  return event.startTime && now.getTime() >= startMs(event) ? 'live' : 'upcoming';
}
/** Optional attendance estimates, separate from ticketing and special-event registration. */
export function canPreRegisterPublicEvent(event: Event, venue: Venue, now = new Date()): boolean {
  return isPublic(event) && venue.active && !!event.startTime && !event.timeTba
    && phase(event, now) === 'upcoming' && event.admission.verified === true
    && event.admission.kind === 'free' && !event.admission.soldOut && !needsTicket(event)
    && !event.registrationUrl && !event.registrationForm;
}
export const preRegistrationLabel = (event: Event) => event.preRegistrationGiveaway
  ? 'Pre-Register & Enter Giveaway' : 'Pre-Register for Free';
export const postponedNotice = (event: Event) => event.status === 'postponed' ? (event.statusNotice || 'This event has been postponed. A new date has not been announced.') : undefined;
export function statusLabel(event: Event, now = new Date()) {
  const value = phase(event, now);
  return ({ upcoming: event.status === 'rescheduled' ? 'Rescheduled' : 'Upcoming', live: event.endTime ? 'Happening now' : 'Started; end time unconfirmed', completed: 'This event has ended', 'past-date': 'Past event date', cancelled: 'Canceled', postponed: 'Postponed. New date to be announced.' })[value];
}
export function expandCatalog(catalog: Catalog, venues: Venue[]) {
  const result = [...catalog.events];
  for (const series of catalog.series) {
    if (!series.confirmedThrough || series.confirmedThrough < series.confirmedFrom || series.weekday < 1 || series.weekday > 7 || !Number.isInteger(series.intervalWeeks) || series.intervalWeeks < 1) throw new Error(`Invalid confirmed recurrence: ${series.id}`);
    const from = Temporal.PlainDate.from(series.confirmedFrom), through = Temporal.PlainDate.from(series.confirmedThrough);
    if (from.until(through).days > 366) throw new Error(`Review a shorter agreement window for ${series.id}`);
    let day = from.add({ days: (series.weekday - from.dayOfWeek + 7) % 7 });
    while (Temporal.PlainDate.compare(day, through) <= 0) {
      const date = day.toString();
      if (!series.excludedDates?.includes(date)) {
        const changes = series.overrides?.find(o => o.originalDate === date)?.changes || {};
        result.push({ ...series.template, date, ...changes, id: `${series.id}-${date}`, slug: changes.slug || `${date}-${series.id}`, seriesId: series.id, originalDate: date } as Event);
      }
      day = day.add({ weeks: series.intervalWeeks });
    }
    const overrideDates=new Set<string>();
    for (const override of series.overrides || []) {
      if (overrideDates.has(override.originalDate)) throw new Error(`Duplicate recurrence override: ${series.id}`);
      overrideDates.add(override.originalDate);
      if (override.originalDate < series.confirmedFrom || override.originalDate > series.confirmedThrough || localDateTime(override.originalDate,'12:00 PM').dayOfWeek !== series.weekday) throw new Error(`Override outside agreement: ${series.id}`);
    }
  }
  const errors = validateEvents(result, venues);
  if (errors.length) throw new Error(errors.join('\n'));
  return result.sort((a,b) => startMs(a) - startMs(b) || a.id.localeCompare(b.id));
}
export function validateEvents(events: Event[], venues: Venue[]) {
  const errors: string[] = [], ids = new Set<string>(), slugs = new Set<string>(), slots = new Set<string>();
  for (const e of events) {
    const fail = (message: string) => errors.push(`${e.id || '(missing ID)'}: ${message}`);
    if (!e.id || ids.has(e.id)) fail('Missing or duplicate ID'); ids.add(e.id);
    if (!e.slug || !/^[a-z0-9-]+$/.test(e.slug) || slugs.has(e.slug)) fail('Missing, invalid, or duplicate canonical slug'); slugs.add(e.slug);
    const v = venues.find(v => v.id === e.venueId);
    if (!v) fail('Unknown venue');
    if (isPublic(e) && (!v?.address || !v.city || !v.state || !/^\d{5}$/.test(v.zip) || !v.addressVerified)) fail('Full verified venue address required for publication');
    if (isPublic(e) && !e.startTime && !e.timeTba) fail('Confirmed start time required for publication unless marked TBA');
    if (e.timeTba && (e.startTime || e.endTime)) fail('Time TBA events must not carry unverified start or end hours');
    if (!e.visibility || !e.publicationStatus || !['public','private'].includes(e.visibility) || !['draft','review','published'].includes(e.publicationStatus)) fail('Explicit visibility and publication state required');
    if (!['scheduled','cancelled','postponed','rescheduled'].includes(e.status)) fail('Invalid event status');
    if (!CATEGORIES.includes(e.eventType as typeof CATEGORIES[number])) fail('Unknown category');
    if (!e.title || !e.description || !e.instructions || !e.image) fail('Title, description, image, and participation instructions required');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) fail('Date must use YYYY-MM-DD');
    if (!Number.isFinite(Date.parse(e.lastUpdated))) fail('Last updated timestamp required');
    try { startMs(e); if (e.endTime && (!e.startTime || endMs(e) <= startMs(e))) fail('End must be after start, including overnight end date'); } catch (err) { fail(String(err)); }
    if (e.status === 'rescheduled' && (!e.previousStartDate || !Number.isFinite(Date.parse(e.previousStartDate)))) fail('Rescheduled events require the previous start date');
    if (e.admission && e.admission.kind !== 'unknown' && !e.admission.verified) fail('Pricing must be verified');
    if (e.admission?.soldOut !== undefined && (typeof e.admission.soldOut !== 'boolean' || (e.admission.soldOut && !needsTicket(e)))) fail('Sold-out status requires a ticketed event');
    if (e.admission?.kind === 'paid' && (!Number.isFinite(e.admission.price) || !(e.admission.price! > 0) || !/^[A-Z]{3}$/.test(e.admission.currency || '') || !e.registrationUrl)) fail('Paid admission requires a positive price, currency and ticket URL');
    if (e.admission?.kind === 'free' && e.admission.price != null && e.admission.price !== 0) fail('Free admission must have a zero price');
    if (isPublic(e) && e.admission?.kind === 'unknown' && !e.admission.reviewNote?.trim()) fail('Confirm admission or flag the missing details in the internal review note');
    if (!e.admission || !['unknown','free','paid'].includes(e.admission.kind)) fail('Admission must be explicit');
    for (const url of [e.registrationUrl,e.facebookEventUrl,...(e.externalListings || []).map(l=>l.url)].filter(Boolean)) if (!/^https:\/\//.test(url!)) fail('External links must use HTTPS');
    if (isPublic(e) && !['cancelled','postponed'].includes(e.status)) { const key = `${e.venueId}|${e.date}|${e.startTime || ''}`; if(slots.has(key)) fail('Conflicting public venue/date/time slot'); slots.add(key); }
  }
  return errors;
}
export const needsTicket = (event: Event) =>
  event.ticketed === true || (event.admission.verified === true && event.admission.kind === 'paid');

export type Filters = { now?: Date; city?: string; venue?: string; category?: string; from?: string; to?: string; price?: string; view?: string; limit?: number };
export function selectEvents(events: Event[], venues: Venue[], filters: Filters = {}) {
  const now = filters.now || new Date();
  const today = localToday(now);
  return events.filter(e => {
    if (!isPublic(e)) return false;
    // Only events spanning today need exact start/end comparisons in Eastern time.
    const endedBeforeToday = (e.endDate || e.date) < today;
    let state: ReturnType<typeof phase>;
    if (e.status === 'cancelled' || e.status === 'postponed') state = e.status;
    else if (endedBeforeToday) state = e.endTime ? 'completed' : 'past-date';
    else if (e.date > today) state = 'upcoming';
    else state = phase(e, now);
    const v = venues.find(v => v.id === e.venueId);
    const upcoming = state === 'upcoming' || state === 'live';
    const matchesView = filters.view === 'archive' ? state === 'completed' || state === 'past-date'
      : filters.view === 'updates' ? state === 'cancelled' || state === 'postponed' || (e.status === 'rescheduled' && upcoming)
      : upcoming;
    if (!matchesView) return false;
    return (!filters.city || v?.city === filters.city) && (!filters.venue || e.venueId === filters.venue) && (!filters.category || e.eventType === filters.category || e.secondaryCategories?.includes(filters.category)) && (!filters.from || (e.endDate || e.date) >= filters.from) && (!filters.to || e.date <= filters.to) && (!filters.price || (filters.price === 'paid' ? needsTicket(e) : e.admission.verified && e.admission.kind === filters.price));
  }).sort((a,b) => (startMs(a)-startMs(b)) * (filters.view === 'archive' ? -1 : 1)).slice(0, filters.limit || Infinity);
}
// Keep on-site links on the current host, including Netlify deploy previews.
export function registrationHref(event: Event) {
  return event.registrationForm ? `/events/${event.slug}/#registration` : event.registrationUrl;
}
export function eventSchema(event: Event, venue: Venue) {
  if (!isPublic(event) || !venue.addressVerified || (!event.startTime && !event.timeTba)) return null;
  const url = `${SITE_URL}/events/${event.slug}/`;
  const status = { scheduled:'EventScheduled', cancelled:'EventCancelled', postponed:'EventPostponed', rescheduled:'EventRescheduled' }[event.status];
  const admission = event.admission;
  return {
    '@context': 'https://schema.org', '@type': 'Event', '@id': `${url}#event`, name: event.title, description: [postponedNotice(event), eventDescription(event)].filter(Boolean).join('\n\n'),
    url, startDate: startIso(event), ...(endIso(event) ? {endDate:endIso(event)} : {}),
    eventStatus: `https://schema.org/${status}`, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(event.status === 'rescheduled' ? {previousStartDate:event.previousStartDate} : {}),
    image: [new URL(event.image,SITE_URL).href],
    location: { '@type':'Place', name:venue.name, address:{ '@type':'PostalAddress', streetAddress:venue.address, addressLocality:venue.city, addressRegion:venue.state, postalCode:venue.zip, addressCountry:'US' } },
    organizer: { '@type':'Organization', '@id':SITE_URL+'/#organization', name:'Four Dogs Entertainment LLC', url:SITE_URL },
    ...(event.status !== 'postponed' && admission.verified && admission.kind !== 'unknown' ? {isAccessibleForFree: admission.kind === 'free', offers:{'@type':'Offer',url:event.registrationUrl || url,price:admission.kind === 'free' ? 0 : admission.price,priceCurrency:admission.currency || 'USD',...(admission.soldOut ? {availability:'https://schema.org/SoldOut'} : {})}} : {}),
  };
}
const eventDateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: TIME_ZONE,
});
const eventMonthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: TIME_ZONE });
const eventWeekdayFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: TIME_ZONE });

export const formatDate = (date: string) => eventDateFormat.format(new Date(`${date}T12:00:00Z`));
export function eventCardDateLabels(date: string) {
  const displayDate = new Date(`${date}T12:00:00Z`);
  return { month: eventMonthFormat.format(displayDate), weekday: eventWeekdayFormat.format(displayDate) };
}
export function listingRevision(event: Event, venue: Venue) {
  // Track public facts, including shared venue changes. Saving tracking metadata
  // or a new lastUpdated timestamp must not invalidate a completed synchronization.
  const facts = {
    id:event.id, title:event.title, theme:event.theme, description:eventDescription(event),
    date:event.date, start:startIso(event), end:endIso(event) || null,
    status:event.status, ...(postponedNotice(event) ? {statusNotice:postponedNotice(event)} : {}), previousStartDate:event.previousStartDate || null,
    venue:{id:venue.id,name:venue.name,address:venue.address,city:venue.city,state:venue.state,zip:venue.zip},
    admission:{kind:event.admission.kind,verified:!!event.admission.verified,price:event.admission.price ?? null,currency:event.admission.currency || null,note:event.admission.note || null,...(event.admission.soldOut ? {soldOut:true} : {})},
    instructions:event.instructions, slug:event.slug, category:event.eventType,
    secondaryCategories:event.secondaryCategories || [], image:event.image,
    registrationUrl:event.registrationUrl || null,
  };
  return `sha256:${createHash('sha256').update(JSON.stringify(facts)).digest('hex')}`;
}
export function listingPackage(event: Event, venue: Venue) {
  if (!isPublic(event)) throw new Error('Only published public events can be distributed');
  const revision=listingRevision(event,venue);
  const ticketed = needsTicket(event);
  const ticketUrl = ticketed && !event.admission.soldOut && ['upcoming','live'].includes(phase(event))
    ? event.registrationUrl : undefined;
  const notice = postponedNotice(event);
  const terms = notice ? 'Registration and ticket purchases are closed.' : event.admission.verified ? event.admission.note || event.admission.kind : event.admission.note || 'Admission has not been confirmed. Contact the venue.';
  return { eventId:event.id, title:event.title, description:notice ? `${notice}\n\n${event.description}` : eventDescription(event), ...(notice ? {statusNotice:notice} : {}), date:event.date, ...(event.timeTba ? {timeTba:true} : {}), start:startIso(event), end:endIso(event) || 'Not confirmed', timeZone:TIME_ZONE, eventStatus:event.status, ticketed, ...(ticketUrl ? {ticketUrl} : {}), ...(event.registrationForm && !event.admission.soldOut && phase(event) === 'upcoming' ? {registrationUrl:event.registrationUrl,registrationLabel:event.registrationLabel} : {}), ...(event.admission.soldOut ? {soldOut:true} : {}), displayStatus:event.admission.soldOut && ['live','upcoming'].includes(phase(event)) ? 'Sold out' : statusLabel(event), ...(event.previousStartDate ? {previousStartDate:event.previousStartDate} : {}), venue:venue.name, address:`${venue.address}, ${venue.city}, ${venue.state} ${venue.zip}`, admission:event.admission.soldOut ? 'Sold out. ' + terms : terms, instructions:notice || event.instructions, url:`${SITE_URL}/events/${event.slug}/`, category:event.eventType, image:new URL(event.image,SITE_URL).href, lastUpdated:event.lastUpdated, listingRevision:revision, externalListings:(event.externalListings || []).map(l=>({...l,needsUpdate:l.syncedRevision !== revision || l.status !== 'current'})) };
}

// Public syndication contract: new staff/editor fields are private by default.
// The opaque revision hashes public facts only; it enables safe downstream invalidation.
// Keep listingPackage for the authorized distribution dashboard and local tracker.
export const PUBLIC_LISTING_FIELDS = [
  'eventId', 'title', 'description', 'statusNotice', 'date', 'timeTba', 'start', 'end',
  'timeZone', 'eventStatus', 'ticketed', 'ticketUrl', 'registrationUrl', 'registrationLabel', 'soldOut', 'displayStatus',
  'previousStartDate', 'venue', 'address', 'admission', 'instructions', 'url',
  'category', 'image', 'lastUpdated', 'listingRevision',
] as const;
export function publicListingPackage(event: Event, venue: Venue) {
  const staff = listingPackage(event, venue);
  return Object.fromEntries(PUBLIC_LISTING_FIELDS.filter(field => field in staff)
    .map(field => [field, staff[field]])) as Pick<typeof staff, typeof PUBLIC_LISTING_FIELDS[number]>;
}
