import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHandler } from '../.netlify/build/entry.mjs';
import { services } from '../src/data/services.ts';
import { localSeoPages } from '../src/data/localSeoPages.ts';
const guides=JSON.parse(fs.readFileSync('src/data/guides.json','utf8'));
import { expandCatalog, publicListingPackage, PUBLIC_LISTING_FIELDS, CATEGORIES, categorySlug, phase, isPublic, selectEvents, localToday, addDays, canPreRegisterPublicEvent } from '../src/lib/event-system.ts';
const handle = createHandler({notFoundContent: fs.readFileSync('dist/404.html', 'utf8')});
const load=dir=>fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(`${dir}/${f}`)));
const catalog={events:load('src/data/events'),series:load('src/data/series')};
const venues=JSON.parse(fs.readFileSync('src/data/venues.json')).venues;
const all=expandCatalog(catalog,venues);
const publicEvents=all.filter(isPublic);
const base='https://4dogsentertainment.com';
const cache=new Map();
async function request(path){
 if(cache.has(path))return cache.get(path);
 const response=await handle(new Request(base+path), {ip:'127.0.0.1'});
 const result={status:response.status,headers:response.headers,body:await response.text()};cache.set(path,result);return result;
}
// The release switch is effective only for production builds. Test both built
// entry points here so layout or CSP changes cannot silently undo the gate.
const browserAnalyticsEnabled = process.env.CONTEXT === 'production'
  && process.env.FDE_BROWSER_ANALYTICS_ENABLED === 'true';
const browserTag = 'https://www.googletagmanager.com/gtm.js?id=GTM-5JT6RV77';
const homeAnalytics = await request('/');
assert.equal(homeAnalytics.body.split(browserTag).length - 1, Number(browserAnalyticsEnabled));
assert.equal(homeAnalytics.headers.get('content-security-policy').includes('www.googletagmanager.com'), browserAnalyticsEnabled);
const bookingAnalytics = fs.readFileSync('dist/booking/index.html', 'utf8');
assert.equal(bookingAnalytics.split(browserTag).length - 1, Number(browserAnalyticsEnabled));
for (const path of ['404.html', 'thank-you/index.html', 'christmas-bingo/forms/index.html']) {
 assert.ok(!fs.readFileSync('dist/' + path, 'utf8').includes(browserTag), path + ' must exclude GTM');
}
for (const headers of [{ DNT: '1' }, { 'Sec-GPC': '1' }]) {
 const optedOut = await handle(new Request(base + '/', { headers }), { ip: '127.0.0.1' });
 assert.ok(!(await optedOut.text()).includes(browserTag));
 assert.ok(!optedOut.headers.get('content-security-policy').includes('www.googletagmanager.com'));
}
const staticRoutes=new Set();
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).forEach(e=>e.isDirectory()?walk(dir+'/'+e.name):staticRoutes.add('/'+(dir+'/'+e.name).slice(5)));
walk('dist');
const paths=['/','/things-to-do-columbia-sc/','/mill/','/christmas-bingo/','/events/','/meet-the-pack/','/for-venues/','/admin/','/admin/distribution/','/event-sitemap.xml','/featured-events.xml','/events/feed.json',...venues.map(v=>`/venues/${v.slug}/`),...services.filter(s=>s.slug!=="weddings").map(s=>`/services/${s.slug}/`),...localSeoPages.map(p=>`/${p.slug}/`),...guides.map(g=>`/guides/${g.slug}/`),...['lexington-sc','columbia-sc','west-columbia-cayce-sc','irmo-chapin-sc','fountain-inn-sc'].map(s=>`/areas/${s}/`),...all.filter(e=>e.visibility==='public'&&e.publicationStatus!=='draft').map(e=>`/events/${e.slug}/`),...CATEGORIES.map(c=>`/events/category/${categorySlug(c)}/`)];
const legacyWedding=await request('/services/weddings/?utm_source=test');
assert.equal(legacyWedding.status,301);
assert.equal(new URL(legacyWedding.headers.get('location'),base).href,base+'/weddings/?utm_source=test');
assert.ok(!fs.readFileSync('dist/sitemap-0.xml','utf8').includes('/services/weddings/'));
const titles=new Map();
let eventSchemas=0;
for(const path of paths){
 const page=await request(path);assert.equal(page.status,200,`${path} status`);
 assert.equal(page.headers.get('cache-control'),'no-store',`${path} status must refresh on each request`);
 if(!page.headers.get('content-type')?.includes('text/html'))continue;
 const title=page.body.match(/<title>(.*?)<\/title>/)?.[1];assert.ok(title,`${path} title`);assert.ok(!titles.has(title),`${path} duplicate title ${title}`);titles.set(title,path);
 if(!path.startsWith('/admin/')){
  assert.ok(page.body.includes(`rel="canonical" href="${base}${path}"`),`${path} canonical`);
  assert.ok(/<meta name="description" content="[^"]+"/.test(page.body),`${path} description`);
 }
 let pageEvents=0;
 for(const m of page.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  const schema=JSON.parse(m[1]);
  if(schema['@type']==='Event'){
   eventSchemas++;
   pageEvents++;
   for(const key of ['name','description','startDate','eventStatus','eventAttendanceMode','location','organizer','image','url'])assert.ok(schema[key],`${path} missing schema ${key}`);
   const sourceEvent=all.find(e=>path===`/events/${e.slug}/`);
   if(sourceEvent?.timeTba){
     assert.match(schema.startDate,/^\d{4}-\d{2}-\d{2}$/,`${path} should have a date-only start when the time is unverified`);
     assert.equal(schema.startDate,sourceEvent.date);
     assert.equal(schema.endDate,undefined);
   }else{
     assert.match(schema.startDate,/T\d\d:\d\d:\d\d-0[45]:00$/);
   }
   assert.ok(schema.location.address.streetAddress&&schema.location.address.addressLocality&&schema.location.address.postalCode);
   assert.equal(schema.organizer.name,'Four Dogs Entertainment LLC');
   assert.ok(sourceEvent);
   const admission=sourceEvent.admission;
   if(sourceEvent.status!=='postponed' && admission.verified && admission.kind!=='unknown'){
     assert.deepEqual(schema.offers,{'@type':'Offer',price:admission.kind==='free'?0:admission.price,priceCurrency:admission.currency || 'USD',url:sourceEvent.registrationUrl || base+path},path);
   }else assert.equal(schema.offers,undefined,path);
  }
 }
 assert.equal(pageEvents,publicEvents.some(e=>path===`/events/${e.slug}/`)?1:0,path);
 for(const m of page.body.matchAll(/(?:href|src)="(\/[^"]*)"/g)){
  const url=m[1].replaceAll('&amp;','&').split(/[?#]/)[0];if(!url||url.startsWith('//')||url.startsWith('/_astro/'))continue;
  if(staticRoutes.has(url)||staticRoutes.has(`${url.replace(/\/$/,'')}/index.html`))continue;
  const linked=await request(url);assert.ok(linked.status<400,`${path} broken internal link ${url}`);
 }
}
// Exercise actual built calendar routes, not just serializer fixtures.
const publicCalendarIndex=await request('/calendar/');
assert.equal(publicCalendarIndex.status,200);
assert.ok(publicCalendarIndex.body.includes('Never Miss a Doggone Good Time.'));
for(const scope of ['all',...venues.filter(v=>v.addressVerified).map(v=>v.id)]){
 const landing=await request('/calendar/'+scope+'/');
 assert.equal(landing.status,200,scope+' subscription landing');
 assert.ok(landing.body.includes('Subscribe in Apple Calendar'));
 assert.ok(landing.body.includes('Desktop setup'));
 assert.ok(landing.body.includes('Subscribe from web'));
 const result=await request('/calendar/'+scope+'.ics');
 assert.equal(result.status,200,scope+' feed');
 assert.match(result.headers.get('content-type'),/^text\/calendar/);
 assert.match(result.headers.get('cache-control'),/max-age=300/);
 assert.ok(result.headers.get('etag'));
 assert.match(result.body,/^BEGIN:VCALENDAR\r\n/);
 assert.ok(result.body.endsWith('END:VCALENDAR\r\n'));
 const uids=[...result.body.replace(/\r\n /g,'').matchAll(/^UID:(.+)\r$/gm)].map(m=>m[1]);
 assert.equal(uids.length,new Set(uids).size,scope+' no duplicate UID');
 for(const uid of uids){
   const e=publicEvents.find(event=>encodeURIComponent(event.id)+'@4dogsentertainment.com'===uid);
   assert.ok(e,scope+' public occurrence only');
   assert.ok(e.startTime&&!e.timeTba,scope+' confirmed time only');
   if(scope!=='all')assert.equal(e.venueId,scope);
 }
}
assert.equal((await request('/calendar/not-a-real-venue.ics')).status,404);
assert.equal((await request('/calendar/event/not-a-real-event.ics')).status,404);
const timedPublic=publicEvents.find(e=>e.startTime&&!e.timeTba&&['upcoming','live'].includes(phase(e)));
if(timedPublic){
 const file=await request('/calendar/event/'+encodeURIComponent(timedPublic.id)+'.ics');
 assert.equal(file.status,200);
 assert.match(file.headers.get('content-disposition'),/attachment/);
 const eventPage=await request('/events/'+timedPublic.slug+'/');
 assert.ok(eventPage.body.includes('id="add-to-calendar"'));
}
const venuePartnerships=await request('/for-venues/');
assert.ok(venuePartnerships.body.includes('A reason to put your place on next week’s calendar.'),'recurring venue outcome is present');
assert.ok(venuePartnerships.body.includes('Owner, Charter 803 Bar &amp; Grill'),'venue partner testimonial has an actual owner attribution');
assert.ok(!venuePartnerships.body.includes('Wedding Couple · Google 5-Star Review'),'wedding review is not misrepresented as a venue-owner testimonial');
assert.ok(venuePartnerships.body.includes('/booking/?service=Venue%20Entertainment'),'weekly partnership booking route is present');
assert.ok(!venuePartnerships.body.includes('Programming aim, inferred from the public schedule'),'internal analysis is absent from customer-facing venue proof');
assert.ok(venuePartnerships.body.includes('How we get started'),'venue inquiry process is explained');
assert.ok(venuePartnerships.body.includes('519 player visits across 20 game nights at five partner venues in November 2026'), 'the November attendance summary renders on the venue page');
for(const phrase of ['Music Bingo','Survey Showdown','Are You Smarter Than a Barstool?','Venue-specific photos'])assert.ok(venuePartnerships.body.includes(phrase),`venue proof includes ${phrase}`);
const venueBooking=fs.readFileSync('dist/booking/index.html','utf8');
for(const field of ['preferred-weeknight','existing-programming','venue-business-goal'])assert.ok(venueBooking.includes(`name="${field}"`),`venue inquiry includes ${field}`);
const calculator=fs.readFileSync('dist/venue-calculator/index.html','utf8');
assert.ok(calculator.includes('Enter your quote'),'calculator leaves the event fee to the venue');
assert.ok(!calculator.includes('value="150"'),'calculator does not publish a Four Dogs fee');
assert.ok(calculator.includes('nothing is saved or sent'),'calculator makes local-only handling clear');
const venuesWithUpcomingPublicEvents=new Set(selectEvents(publicEvents,venues,{now:new Date()}).map(event=>event.venueId));
for(const venue of venues.filter(venue=>venue.active && venuesWithUpcomingPublicEvents.has(venue.id))){
 assert.ok(venuePartnerships.body.includes('/venues/'+venue.slug+'/'),'venue partnership page links current public event partner '+venue.name);
}
const home=await request('/');assert.ok(!home.body.includes('Marvel Trivia'),'homepage excludes expired July event');assert.ok(!home.body.includes('data-past-only'),'no duplicate hidden past status text');
const calendar=await request('/events/');assert.ok(!calendar.body.includes('Marvel Trivia'),'calendar excludes expired July event');

const visitorPath = '/things-to-do-columbia-sc/';
const visitor = await request(visitorPath);
assert.ok(home.body.includes('href="' + visitorPath + '"'));
assert.ok(visitor.body.includes('Find Your Next Night Out') && visitor.body.includes('Find a Night for Your Crew'));
assert.equal(visitor.body.includes('name="robots" content="noindex'), process.env.CONTEXT !== 'production');
const localNights = selectEvents(publicEvents, venues).filter(e => {
  const v = venues.find(v => v.id === e.venueId);
  return phase(e) === 'upcoming' && e.startTime && !e.timeTba && !e.admission.soldOut &&
    v.active && v.addressVerified && ['Columbia','Cayce','West Columbia','Lexington','Irmo','Chapin'].includes(v.city);
}).slice(0, 3);
assert.deepEqual([...visitor.body.matchAll(/data-event-id="([^"]+)"/g)].map(m=>m[1]), localNights.map(e=>e.id));
for (const e of localNights) {
  assert.ok(visitor.body.includes('src="' + e.image + '"'));
  const detail = (await request('/events/' + e.slug + '/')).body;
  assert.ok(detail.includes('data-share-event') && detail.includes('data-copy-event'));
  assert.ok(detail.includes('value="' + base + '/events/' + e.slug + '/"'));
}
const moved = publicEvents.find(e => e.id === 'wesco-2027-01-07');
const movedPath = '/events/' + moved.slug + '/';
const movedPage = (await request(movedPath)).body;
const movedSchema = [...movedPage.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(m => JSON.parse(m[1])).find(s => s['@type'] === 'Event');
assert.equal(movedSchema.eventStatus, 'https://schema.org/EventRescheduled');
assert.equal(movedSchema.startDate, '2027-01-08T19:00:00-05:00');
assert.equal(movedSchema.previousStartDate, '2027-01-07T19:00:00-05:00');
assert.match(movedPage, /property="og:title" content="[^"]*Jan 8/);
assert.equal(JSON.parse((await request(movedPath+'listing.json')).body).date,'2027-01-08');
const movedFile = (await request('/calendar/event/' + moved.id + '.ics')).body;
assert.match(movedFile,/UID:wesco-2027-01-07@4dogsentertainment.com/);
assert.match(movedFile,/DTSTART:20270109T000000Z/);

const wescoNotice='Thursday Karaoke at WesCo Brew & Bowl is on hold during the colder months. Check the calendar for confirmed Thursday Music Bingo nights.';
const hasWescoNotice=(html)=>html.includes(wescoNotice.replace('&','&amp;'));
const wescoVenuePath='/venues/wesco-brew-and-bowl-trivia-cayce-sc/';
const wescoVenue=await request(wescoVenuePath);
const activeNotice = localToday() >= '2026-11-19' && localToday() <= '2026-12-17';
assert.equal(hasWescoNotice(home.body),false,'seasonal notice belongs on the venue page');
assert.equal(hasWescoNotice(wescoVenue.body),activeNotice);
assert.equal(hasWescoNotice(calendar.body),false,'unfiltered calendar starts with event discovery');
const wescoDates=[
 ['2026-11-19','90s vs. 2000s: The Ultimate Throwback Music Bingo','90s-vs-2000s-the-ultimate-throwback-music-bingo-wesco-2026-11-19'],
 ['2026-12-03','Taylor Swift & Friends Music Bingo','taylor-swift-and-friends-music-bingo-wesco-2026-12-03'],
 ['2026-12-10','1980s vs. 1990s Music Bingo','1980s-vs-1990s-music-bingo-wesco-2026-12-10'],
 ['2026-12-17','Christmas Music Bingo','christmas-music-bingo-wesco-2026-12-17']
];
const wescoCalendar=await request('/events/?venue=wesco&from=2026-11-19&to=2026-12-17');
const filteredIds=[...wescoCalendar.body.matchAll(/data-event-id="([^"]+)"/g)].map(m=>m[1]);
for(const [date,title,slug] of wescoDates){
 const identifier='wesco-thursday-karaoke-2026-'+date;
 const eventRecord=all.find(e=>e.id===identifier);
 assert.ok(eventRecord,date+' replacement event exists in catalog');
 const isUpcoming=['upcoming','live'].includes(phase(eventRecord));
 assert.equal(filteredIds.filter(id=>id===identifier).length,isUpcoming?1:0,date+' calendar shows one listing only while upcoming');
 // The venue's Coming up list intentionally excludes already-started events, unlike the full calendar.
 assert.equal([...wescoVenue.body.matchAll(/data-event-id="([^"]+)"/g)].filter(m=>m[1]===identifier).length,phase(eventRecord)==='upcoming'?1:0,date+' venue page shows one listing only before the start');
 const page=await request('/events/'+slug+'/');
 assert.equal(page.status,200,slug+' published page');
 assert.ok(page.body.includes('<h1>'+title.replaceAll('&','&amp;')+'</h1>'),slug+' exact heading');
 assert.ok(page.body.includes('7:00 PM'),slug+' confirmed start');
 assert.ok(!page.body.includes('Start time to be announced'),slug+' should not show pending start');
 assert.ok(page.body.includes('End time has not been confirmed.'),slug+' must not invent an end time');
 assert.equal(hasWescoNotice(page.body),activeNotice && isUpcoming,slug+' hold notice');
 assert.ok(page.body.includes('We play song clips. If you hear a song on your card, mark it and play for bingo.'),slug+' game rules');
 const eventSchemas=[...page.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1])).filter(s=>s['@type']==='Event');
 assert.equal(eventSchemas.length,1,slug+' event structured data');
 assert.equal(eventSchemas[0].name,title);
 assert.equal(eventSchemas[0].startDate,date+'T19:00:00-05:00');
 assert.equal(eventSchemas[0].endDate,undefined);
}
assert.ok(!filteredIds.some(id=>all.find(e=>e.id===id)?.eventType==='Karaoke'),'no future WesCo Thursday Karaoke in calendar');
assert.ok(!filteredIds.some(id=>all.find(e=>e.id===id)?.date==='2026-11-26'),'Nov 26 is excluded');
// Keep the already-shared Thanksgiving Eve URL working while showing the corrected Tuesday date.
const wescoThanksgiving=await request('/events/home-for-the-holidays-thanksgiving-eve-game-night-wesco-2026-11-25/');
assert.equal(wescoThanksgiving.status,200,'WesCo shared holiday event URL must remain accessible');
assert.ok(wescoThanksgiving.body.includes('Home for the Holidays: Thanksgiving Week Game Night'),'corrected holiday title');
assert.ok(wescoThanksgiving.body.includes('Tuesday, November 24, 2026'),'corrected weekday and date');
assert.ok(wescoThanksgiving.body.includes('Previously scheduled for November 25, 2026'),'show prior Wednesday date');
const thanksgivingSchema=[...wescoThanksgiving.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1])).find(s=>s['@type']==='Event');
assert.ok(thanksgivingSchema,'WesCo holiday event schema exists');
assert.equal(thanksgivingSchema.startDate,'2026-11-24T19:00:00-05:00');
assert.equal(thanksgivingSchema.previousStartDate,'2026-11-25T19:00:00-05:00');
assert.equal(thanksgivingSchema.eventStatus,'https://schema.org/EventRescheduled');
const canceledFamily=await request('/events/family-favorites-wesco-brew-bowl-2026-11-24/');
assert.equal(canceledFamily.status,200,'canceled Family Favorites URL remains valid');
assert.ok(canceledFamily.body.includes('Home for the Holidays: Thanksgiving Week Game Night'),'cancelled listing points to Tuesday replacement');
assert.ok(canceledFamily.body.includes('Tuesday, November 24'),'the former Tuesday event clarifies the new date');
const charterDec17=await request('/events/live-music-bingo-soda-city-serenade-charter-803-2026-12-17/');
assert.equal(charterDec17.status,200,'Charter 803 live Music Bingo event remains published');
assert.ok(charterDec17.body.includes('Soda City Serenade'));
const liveBingo = all.find(event => event.id === 'charter-803-2026-12-17');
const receipt = fs.readFileSync('dist/register/live-music-bingo-2026-12-17/index.html', 'utf8');
const registrationFields = html => {
  const form = html.match(/<form [^>]*name="live-music-bingo-2026-12-17"[^>]*>([\s\S]*?)<\/form>/);
  assert.ok(form, 'Live Music Bingo has a detectable form');
  return [...form[1].matchAll(/<input[^>]* name="([^"]+)"/g)].map(match => match[1]);
};
assert.deepEqual(registrationFields(receipt), ['form-name','bot-field','first-name','last-name','email','phone','party-size','email-updates']);
if (phase(liveBingo) === 'upcoming') assert.deepEqual(registrationFields(charterDec17.body), registrationFields(receipt));
assert.ok(receipt.includes('You’re on the list!'));
assert.doesNotMatch(charterDec17.body, /buytickets\.at|\$100 cash|\$15 advance|\$20 (?:at the )?door/i);

// Public pre-registration stays independent of the unfinished RSVP database.
const optionalReceipt = fs.readFileSync('dist/register/preregistration-received/index.html', 'utf8');
const optionalFields = html => {
  const form = html.match(/<form [^>]*name="public-event-preregistration"[^>]*>([\s\S]*?)<\/form>/);
  assert.ok(form, 'Optional event registration has a detectable form');
  return [...form[1].matchAll(/<input[^>]* name="([^"]+)"/g)].map(match => match[1]);
};
assert.deepEqual(optionalFields(optionalReceipt), ['form-name','event-id','event-title','event-date','venue','bot-field','name','email','party-size']);
assert.match(optionalReceipt, /Thanks for pre-registering!/);
assert.doesNotMatch(charterDec17.body, /name="public-event-preregistration"/);
for (const event of publicEvents) {
  const venue = venues.find(v => v.id === event.venueId);
  if (!canPreRegisterPublicEvent(event, venue)) continue;
  const eventPage = await request('/events/'+event.slug+'/');
  assert.equal(eventPage.status, 200);
  assert.deepEqual(optionalFields(eventPage.body), optionalFields(optionalReceipt));
  assert.ok(eventPage.body.includes('href="#pre-registration"'));
  assert.ok(eventPage.body.includes('name="event-id" value="'+event.id+'"'));
  if (event.preRegistrationGiveaway) assert.match(eventPage.body, /One randomly selected pre-registered guest/);
}
const futureEvent=publicEvents.find(e=>['upcoming','live'].includes(phase(e)));
if(futureEvent){const future=await request(`/events/${futureEvent.slug}/`);assert.ok(!future.body.includes('This event has passed'),'future event has no passed label');assert.ok(!future.body.includes('This event has ended'),'future event has no completed label');}
for(const [query,venue] of [['city=Cayce','wesco'],['venue=black-sheep','black-sheep']]){
 const p=await request('/events/?'+query);const ids=[...p.body.matchAll(/data-event-id="([^"]+)"/g)].map(m=>m[1]);assert.ok(ids.every(id=>all.find(e=>e.id===id)?.venueId===venue));const expected=selectEvents(all,venues,{from:localToday(),to:addDays(localToday(),29),...(query.startsWith('city=')?{city:'Cayce'}:{venue})});assert.deepEqual(ids,expected.map(e=>e.id));
}
const calendarToday = localToday();
const calendarTomorrow = addDays(calendarToday, 1);
const calendarSunday = addDays(calendarToday, (7 - new Date(calendarToday + 'T12:00:00Z').getUTCDay()) % 7);
for (const [range, from, to] of [
  ['tonight', calendarToday, calendarToday],
  ['tomorrow', calendarTomorrow, calendarTomorrow],
  ['week', calendarToday, calendarSunday],
  ['all', calendarToday, ''],
]) {
  const page = await request('/events/?range=' + range);
  assert.equal(page.status, 200);
  assert.ok(page.body.includes('name="robots" content="noindex,follow"'));
  assert.ok(page.body.includes('rel="canonical" href="' + base + '/events/"'));
  const resultList =  /<div class="[^"]*\bevent-list\b[^"]*"/.test(page.body) ? page.body : '';
  const ids = [...resultList.matchAll(/data-event-id="([^"]+)"/g)].map(m => m[1]);
  const expected = selectEvents(all, venues, { from, to });
  assert.deepEqual(ids, expected.map(event => event.id), range);
}
const bingos = selectEvents(all, venues, { category: 'Music Bingo' });
const firstBingo = bingos.find(e=>phase(e)==='upcoming');
if (firstBingo && firstBingo.date > calendarToday && !bingos.some(e=>phase(e)==='live')) {
  const emptyWithNext = await request('/events/?range=tonight&category=Music+Bingo');
  assert.ok(emptyWithNext.body.includes('Next event matching your filters'));
  assert.ok(emptyWithNext.body.includes('data-event-id="' + firstBingo.id + '"'));
}
const musicBingo = await request('/services/music-bingo/');
assert.ok(musicBingo.body.includes('id="upcoming-music-bingo"'));
if (firstBingo && firstBingo.date <= addDays(calendarToday, 30)) {
  assert.ok(musicBingo.body.includes('data-event-id="' + firstBingo.id + '"'));
}
assert.equal((await request('/services/not-a-real-service/')).status, 404);
const archive=await request('/events/?view=archive');assert.ok(archive.body.includes('Marvel Trivia'));
const noMatches=await request('/events/?city=Irmo');assert.ok(noMatches.body.includes('No matching events'));
const invalidRange=await request('/events/?from=2026-12-01&to=2026-10-01');assert.ok(invalidRange.body.includes('role="alert"'));
const free=await request('/events/?price=free');assert.ok(!free.body.includes('data-event-id="charter-2026-10-30"'));
const mystery=await request('/events/2026-10-30-saluda-mill-murder-black-sheep-bourbon-society-lexington-sc/');assert.ok(mystery.body.includes('Black Sheep Bourbon Society'));assert.ok(mystery.body.includes('2026-10-30T19:30:00-04:00'));assert.ok(mystery.body.includes('21+'));assert.ok(mystery.body.includes('photo ID'));
const pendingReview=all.find(e=>e.visibility==='public'&&e.publicationStatus==='review');if(pendingReview){const review=await request(`/events/${pendingReview.slug}/`);assert.ok(review.body.includes('name="robots" content="noindex,follow"'));assert.ok(!review.body.includes('"@type":"Event"'));}else assert.ok(all.every(e=>e.publicationStatus!=='review'),'no stale review records remain when all scheduled events are approved');
const sitemap=await request('/event-sitemap.xml');assert.ok(sitemap.body.includes('aura-thursday-trial-2026'));assert.ok(sitemap.body.includes('spooky-music-bingo-wesco-2026-10-27'));assert.ok(!sitemap.body.includes('movies-music-monsters-wesco-2026-10-27'));
const feed=JSON.parse((await request('/events/feed.json')).body);assert.ok(feed.events.every(e=>!('assignedHost' in e)));assert.ok(feed.events.every(e=>!e.title.includes('Wedding')));
const listing=JSON.parse((await request('/events/2026-10-30-saluda-mill-murder-black-sheep-bourbon-society-lexington-sc/listing.json')).body);
assert.equal(listing.venue,'Black Sheep Bourbon Society');
assert.equal(listing.end,'Not confirmed');
for (const item of [listing, ...feed.events, ...feed.updates]) {
 assert.ok(Object.keys(item).every(key=>PUBLIC_LISTING_FIELDS.includes(key)), 'Only permitted public distribution fields');
 assert.ok(!('externalListings' in item), 'Staff reconciliation metadata stays private');
 assert.match(item.listingRevision, /^sha256:[a-f0-9]{64}$/);
}
const pendingTime = feed.events.find(item=>item.eventId==='charter-803-2027-01-28');
if(pendingTime){
 assert.equal(pendingTime.timeTba,true);
 assert.equal(pendingTime.start,'2027-01-28');
 assert.equal(pendingTime.end,'Not confirmed');
}
const fictionalEvent={...publicEvents[0],externalListings:[{platform:'Fictional listing',status:'needs-review',syncedRevision:'FICTIONAL REVISION',notes:'FICTIONAL INTERNAL NOTE'}]};
assert.doesNotMatch(JSON.stringify(publicListingPackage(fictionalEvent,venues.find(v=>v.id===fictionalEvent.venueId))), /FICTIONAL|externalListings/);

assert.equal((await request('/events/not-a-real-event/')).status,404);
const desk=await request('/admin/distribution/');assert.ok(desk.body.includes('Event listing desk'));if(publicEvents.some(e=>e.externalListings?.length)||selectEvents(all,venues,{from:localToday(),to:addDays(localToday(),30)}).length){assert.ok(desk.body.includes('Ready-to-submit event text'));assert.ok(desk.body.includes('sha256:'));}assert.ok(desk.headers.get('x-robots-tag')?.includes('noindex'));
const attendee=await request('/events/heroes-villains-everything-in-between-wesco-2026-10-20/');assert.ok(attendee.body.includes('Free admission.'));assert.ok(attendee.body.includes('\"isAccessibleForFree\":true'));assert.ok(!attendee.body.includes('Admission has not been confirmed'));assert.ok(!mystery.body.includes('The event end time has not been confirmed'));assert.ok(!calendar.body.includes('>Public event feed</a>'));
const result={testedAt:new Date().toISOString(),dynamicRoutes:paths.length,eventSchemas,renderedRequests:cache.size,checks:'Initial HTML, chronology/archives, filters, event status, canonical URLs, schema, internal links/assets, sitemap, public feeds, conflict suppression, and 404s passed. Hosted browser and external validator results are recorded separately in the completion report.'};
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/ssr-qa.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));

const filteredCalendar = await request('/events/?city=Cayce');
assert.match(filteredCalendar.body, /name="robots" content="noindex,follow"/);
assert.equal((await request('/events/')).body.includes('name="robots" content="noindex'),process.env.CONTEXT !== 'production');
for (const venue of venues) {
  assert.doesNotMatch((await request('/venues/' + venue.slug + '/')).body, /except ticketed murder mystery/);
}
for (const event of publicEvents.filter(e => e.registrationUrl)) {
  const page = await request('/events/' + event.slug + '/');
  if (page.body.includes('href="' + event.registrationUrl + '"')) {
    assert.match(page.body, /data-event-action="registration_click"/);
    assert.match(page.body, /data-event-action="directions_click"/);
  }
}

// Actual rendered routes and machine-readable surfaces for postponed Matchmas.
const matchmas=all.find(e=>e.id==='charter-803-2026-12-03');
const matchmasPath='/events/'+matchmas.slug+'/';
const matchmasPage=await request(matchmasPath);
assert.equal(matchmasPage.status,200); assert.ok(matchmasPage.body.includes('POSTPONED')&&matchmasPage.body.includes(matchmas.statusNotice));
assert.ok(!matchmasPage.body.includes(matchmas.registrationUrl)); assert.ok(!matchmasPage.body.includes('id="add-to-calendar"')); assert.ok(!matchmasPage.body.includes('href="/register/?event='+matchmas.id));
const updatePage=await request('/events/?view=updates'); assert.ok(updatePage.body.includes('data-event-id="'+matchmas.id+'"')&&updatePage.body.includes(matchmas.statusNotice));
for(const path of ['/','/events/','/events/?venue=charter-803','/events/category/other-public-events/','/venues/charter-803-trivia-music-bingo-lexington-sc/','/calendar/all/','/calendar/charter-803/'])assert.ok(!(await request(path)).body.includes('data-event-id="'+matchmas.id+'"'),path+' excludes postponed event');
assert.equal((await request('/calendar/event/'+matchmas.id+'.ics')).status,404);
const packageData=JSON.parse((await request(matchmasPath+'listing.json')).body); assert.equal(packageData.eventStatus,'postponed'); assert.equal(packageData.ticketUrl,undefined);
const matchmasFeed=JSON.parse((await request('/events/feed.json')).body); assert.ok(!matchmasFeed.events.some(e=>e.eventId===matchmas.id)); assert.ok(matchmasFeed.updates.some(e=>e.eventId===matchmas.id&&e.eventStatus==='postponed'));

// Public release approval is independent of configured backend infrastructure.
const closedRegistration = await handle(new Request(base+'/api/registration/', {method:'POST', headers:{'content-type':'application/json','origin':base}, body:'{}'}), {ip:'127.0.0.1'});
assert.equal(closedRegistration.status,503,'unreleased public registrations fail closed');
const closedPage = await request('/register/');
assert.ok(!closedPage.body.includes('id="free-registration"'),'no unfinished public registration form');

// Audit 10–12: exercise recovery and disabled registration through the Netlify adapter.
const missingMarketing = await request('/audit-missing-marketing-page/');
assert.equal(missingMarketing.status,404);
assert.match(missingMarketing.headers.get('content-type'),/text\/html/);
assert.ok(missingMarketing.body.includes('That dog wandered off.'));
assert.match(missingMarketing.body, /href="\/events\/"[^>]*>Find Events<\/a>/);
assert.match(missingMarketing.body, /href="\/"[^>]*>Home<\/a>/);
assert.ok(!missingMarketing.body.includes(browserTag));
for (const html of [home.body,bookingAnalytics,closedPage.body]) {
 assert.ok(!html.includes('static.slicktext.com'),'unused SlickText request is absent');
}
assert.ok(home.body.includes('sms:+18336315496?body=PACK'),'native SMS handoff remains');
assert.ok(home.body.includes('Recurring promotional texts. Message and data rates may apply. Reply STOP to unsubscribe.'));
assert.ok(!closedPage.body.includes('Save your private link'),'disabled registration does not imply a link was issued');
assert.ok(!closedPage.body.includes('class="registration-help"'),'disabled registration omits active-only help');
assert.equal((closedPage.body.match(/Online registration is not available/g)||[]).length,1);
for (const name of fs.readdirSync('dist').filter(name=>/^sitemap.*\.xml$/.test(name))) {
 assert.ok(!fs.readFileSync('dist/'+name,'utf8').includes(base+'/register/'),'registration is excluded from '+name);
}
for (const path of ['/staff/check-in/','/register/confirmation/?code=fixture-not-a-real-rsvp']) {
 const sensitive = await request(path);
 assert.ok(!sensitive.body.includes('static.slicktext.com'));
 assert.ok(!sensitive.body.includes('data-pack-popup'));
 assert.ok(!sensitive.headers.get('content-security-policy')?.includes('slicktext'));
}

const missingGuide = await request('/guides/audit-missing-guide/');
assert.equal(missingGuide.status,404);
assert.ok(missingGuide.body.includes('That dog wandered off.'));
const guestGuide = await request('/guides/best-trivia-nights-lexington-sc/');
assert.equal(guestGuide.status,200);
assert.ok(guestGuide.body.includes('Upcoming trivia in Lexington'));

const weddingPage = fs.readFileSync('dist/weddings/index.html','utf8');
if (['deploy-preview','branch-deploy'].includes(process.env.CONTEXT)) {
  assert.match(weddingPage, /name="robots" content="noindex,nofollow"/);
} else if (process.env.CONTEXT === 'production') {
  assert.doesNotMatch(weddingPage, /name="robots" content="noindex/);
}

// A visitor can arrive via either spelling. The sitemap version is canonical.
for (const slug of ['wedding-dj-columbia-sc','wedding-dj-lexington-sc','corporate-event-entertainment-columbia-sc','events','music-bingo-columbia-sc']) {
  const alternate = await request('/'+slug+'?utm_source=venue');
  assert.ok(alternate.body.includes('rel="canonical" href="'+base+'/'+slug+'/"'), slug+' has one canonical');
}
for (const slug of ['music-bingo-columbia-sc','trivia-night-lexington-sc']) {
  const html=(await request('/'+slug+'/')).body;
  assert.ok(html.indexOf('id="upcoming-events"') > 0 && html.indexOf('id="upcoming-events"') < html.indexOf('class="local-seo-photo"'));
}
assert.match((await request('/corporate-event-entertainment-columbia-sc/')).body,/id="doggone-pricey"/);
