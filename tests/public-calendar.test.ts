import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expandCatalog, type Event, type Series } from '../src/lib/event-system.ts';
import type { Venue } from '../src/data/venues.ts';
import { calendarComponent, calendarDescription, calendarEligible, calendarFeed, calendarLanding, calendarResponse, calendarRevision, calendarSaveable, calendarUid, calendarUnavailable, calendarVenues, foldCalendarLine, googleEventLink, icalText, renderCalendar, selectCalendarEvents } from '../src/lib/public-calendar.ts';
const venues = JSON.parse(fs.readFileSync('src/data/venues.json','utf8')).venues as Venue[];
const load = <T>(dir: string): T[] => fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(dir+'/'+f,'utf8')));
const all = expandCatalog({events:load<Event>('src/data/events'),series:load<Series>('src/data/series')}, venues);
const wesco = venues.find(v=>v.id==='wesco')!;
const charter = venues.find(v=>v.id==='charter-803')!;
const now = new Date('2026-11-30T12:00:00Z');
const source = all.find(e=>e.seriesId==='wesco-thursday-karaoke-2026' && e.originalDate==='2026-12-03');
assert.ok(source, 'The confirmed December 3 WesCo occurrence must be present in the expanded catalog');
const event = (patch:Partial<Event> = {}):Event => ({...source, ...patch});
const unfold = (text:string) => text.replace(/\r\n[ \t]/g,'');
const render = (items:Event[], revision=0) => unfold(renderCalendar(items, venues, 'Test', revision));
const ids = (body:string) => [...body.matchAll(/^UID:(.+)\r$/gm)].map(m=>m[1]);
test('Public catalogue subscriptions derive confirmed timed occurrences from one source',()=>{
  const upcoming = selectCalendarEvents(all, venues, 'all', now);
  assert.ok(upcoming.some(e=>e.id===source.id));
  assert.ok(upcoming.every(calendarEligible));
  assert.ok(!upcoming.some(e=>e.visibility==='private'||e.publicationStatus!=='published'));
  const full = render(upcoming);
  assert.equal(ids(full).length, new Set(ids(full)).size);
  const scoped = selectCalendarEvents(all, venues, 'wesco', now);
  assert.ok(scoped.length && scoped.every(e=>e.venueId==='wesco'));
  for(const e of scoped) assert.ok(ids(full).includes(calendarUid(e)));
  assert.ok(calendarVenues(all,venues).some(v=>v.id==='wesco'));
  assert.ok(!calendarVenues(all,venues).some(v=>v.id==='aura'));
});
test('Publish, hide private/draft, missing start and review records; do not leak internal fields',()=>{
  const newEvent=event({id:'new',slug:'new',assignedHost:'Private host',reviewReason:'Secret',externalListings:[{platform:'secret',status:'current'}]});
  const privateEvent=event({id:'private',visibility:'private',description:'Private wedding secret'});
  const draft=event({id:'draft',publicationStatus:'draft'});
  const review=event({id:'review',publicationStatus:'review'});
  const tba=event({id:'tba',startTime:undefined,timeTba:true});
  const result=selectCalendarEvents([newEvent,privateEvent,draft,review,tba],venues,'wesco',now);
  assert.deepEqual(result.map(e=>e.id),['new']);
  const output=render([newEvent,privateEvent,draft,review,tba]);
  assert.deepEqual(ids(output),[calendarUid(newEvent)]);
  assert.doesNotMatch(output,/Private host|Private wedding secret|Secret|platform:secret/);
  assert.equal(calendarSaveable(tba,now),false);
});
test('Reschedules and venue moves preserve UID; old scope no longer contains moved event',()=>{
  const before=event({lastUpdated:'2026-11-20T15:00:00Z'});
  const after=event({date:'2026-12-04',startTime:'8:00 PM',status:'rescheduled',previousStartDate:'2026-12-03T19:00:00-05:00',lastUpdated:'2026-11-30T15:00:00Z'});
  assert.equal(calendarUid(before),calendarUid(after));
  assert.match(render([before]),/DTSTART:20261204T000000Z/);
  assert.match(render([after]),/DTSTART:20261205T010000Z/);
  assert.ok(calendarRevision(after).sequence>calendarRevision(before).sequence);
  assert.ok(calendarRevision(before,1796060000).sequence>calendarRevision(before,1796000000).sequence);
  const moved=event({venueId:charter.id});
  assert.deepEqual(selectCalendarEvents([moved],venues,'wesco',now),[]);
  assert.deepEqual(selectCalendarEvents([moved],venues,charter.id,now).map(calendarUid),[calendarUid(before)]);
  assert.match(render([moved]),/LOCATION:Charter 803 Bar & Grill/);
});
test('Canceled and postponed slots retain UID, recent records and explicit canceled status, without ticket solicitation',()=>{
  for (const status of ['cancelled','postponed'] as const) {
    const canceled=event({status,registrationUrl:'https://example.com/ticket'});
    const output=render(selectCalendarEvents([canceled],venues,'wesco',now));
    assert.deepEqual(ids(output),[calendarUid(source)]);
    assert.match(output,/STATUS:CANCELLED/);
    assert.match(output,/TRANSP:TRANSPARENT/);
    assert.doesNotMatch(output,/example.com\/ticket/);
    assert.equal(calendarSaveable(canceled,now),false);
  }
  const old=event({status:'cancelled',date:'2026-01-01',lastUpdated:'2026-01-01T00:00:00Z'});
  assert.equal(selectCalendarEvents([old],venues,'wesco',now).length,0);
  const removed=selectCalendarEvents([],venues,'wesco',now);
  assert.equal(ids(render(removed)).length,0);
});
test('Venue directory is dynamic, retired known feeds remain valid and new partners appear',()=>{
  const newVenue={...wesco,id:'new-venue',name:'New Venue',active:true};
  const moved=event({venueId:newVenue.id});
  assert.ok(calendarVenues([moved],[...venues,newVenue]).some(v=>v.id===newVenue.id));
  assert.ok(!calendarVenues([moved],[{...newVenue,active:false}]).length);
  assert.equal(calendarLanding(newVenue.id),'/calendar/new-venue/');
  assert.equal(calendarFeed(newVenue.id),'/calendar/new-venue.ics');
  const empty=renderCalendar([],[], 'Retired venue');
  assert.match(empty,/BEGIN:VTIMEZONE/);
  assert.doesNotMatch(empty,/BEGIN:VEVENT/);
});
test('RFC 5545 escaping, Unicode folding, CRLF, no injection or alarms',()=>{
  const special='Boze’s, trivia; music\\bingo\nBEGIN:VALARM 🐶 ' + 'é🐶'.repeat(90);
  const input=event({title:special,description:special});
  const output=renderCalendar([input,input],venues,'Boze’s & Friends');
  for(const line of output.split('\r\n')) assert.ok(Buffer.byteLength(line,'utf8')<=75);
  assert.equal(output.replace(/\r\n/g,'').includes('\n'),false);
  const flat=unfold(output);
  assert.ok(flat.includes('SUMMARY:'+icalText(special)));
  assert.ok(!flat.includes('\r\nBEGIN:VALARM'));
  assert.equal(ids(flat).length,1);
  assert.equal(foldCalendarLine('X:'+'é'.repeat(50)).replace(/\r\n /g,''),'X:'+'é'.repeat(50));
});
test('Exact UTC instant across Eastern daylight saving and overnight; omit unknown end',()=>{
  const spring=event({date:'2027-03-13',startTime:'11:30 PM',endDate:'2027-03-14',endTime:'3:30 AM'});
  const fall=event({date:'2026-11-01',startTime:'1:15 AM',endTime:'2:30 AM',dstDisambiguation:'later'});
  assert.match(render([spring]),/DTSTART:20270314T043000Z\r\nDTEND:20270314T073000Z/);
  assert.match(render([fall]),/DTSTART:20261101T061500Z\r\nDTEND:20261101T073000Z/);
  assert.doesNotMatch(render([event({endTime:undefined})]),/DTEND:/);
  assert.match(calendarDescription(event({endTime:undefined})),/End time has not been confirmed/);
  assert.equal(googleEventLink(event({endTime:undefined}),wesco),undefined);
  const timed=event({endTime:'9:00 PM'});
  const google=new URL(googleEventLink(timed,wesco)!);
  assert.equal(google.searchParams.get('dates'),'20261204T000000Z/20261204T020000Z');
  assert.equal(google.searchParams.get('ctz'),'America/New_York');
});
test('Feed HTTP media type, conditional refresh, transient failure and single-file disposition',async()=>{
  const body=renderCalendar([source],venues,'Test');
  const url='https://example.com/calendar/wesco.ics';
  const response=calendarResponse(new Request(url),body);
  assert.equal(response.status,200);
  assert.match(response.headers.get('content-type')!,/^text\/calendar/);
  assert.match(response.headers.get('cache-control')!,/max-age=300/);
  assert.equal(await response.text(),body);
  const etag=response.headers.get('etag')!;
  const conditional=calendarResponse(new Request(url,{headers:{'If-None-Match':etag}}),body);
  assert.equal(conditional.status,304);
  assert.equal(await conditional.text(),'');
  const updated=calendarResponse(new Request(url,{headers:{'If-None-Match':etag}}),renderCalendar([event({title:'Changed'})],venues,'Test'));
  assert.equal(updated.status,200);
  assert.notEqual(updated.headers.get('etag'),etag);
  assert.equal(await calendarResponse(new Request(url,{method:'HEAD'}),body).text(),'');
  assert.match(calendarResponse(new Request(url),body,'event.ics').headers.get('content-disposition')!,/attachment/);
  assert.equal(calendarUnavailable().status,503);
  assert.equal(calendarUnavailable().headers.get('cache-control'),'no-store');
});

test('Matchmas withdraws the original appointment from subscriber calendars without allowing new saves',()=>{
 const e=all.find(e=>e.id==='charter-803-2026-12-03')!;
 assert.equal(calendarSaveable(e,now),false); assert.equal(googleEventLink(e,charter),undefined);
 for(const scope of ['all','charter-803']){
  const output=render(selectCalendarEvents(all,venues,scope,now));
  const component=output.split('BEGIN:VEVENT').find(x=>x.includes('UID:'+calendarUid(e)))!;
  assert.ok(component.includes('STATUS:CANCELLED')); assert.ok(component.includes('SUMMARY:Postponed:')); assert.ok(!component.includes(e.registrationUrl!));
 }
});


test('Calendar promotional descriptions include the exact tagline once, without staff notes', () => {
 const fixture = { ...event(), externalListings:[{platform:'Fictional',status:'review',notes:'FICTIONAL INTERNAL NOTE'}] };
 const text = calendarDescription(fixture);
 assert.equal(text.split('Bring your people. We’ll bring the Doggone Good Time.').length-1,1);
 assert.doesNotMatch(text,/FICTIONAL INTERNAL NOTE/);
});

test('Protected December 16 Charter and Bozes occurrences retain independent calendar identities',()=>{
 const charter=all.find(e=>e.id==='charter-803-2026-12-16')!;
 const bozes=all.find(e=>e.id==='bozes-2026-12-16')!;
 assert.ok(charter); assert.ok(bozes);
 assert.equal(calendarUid(charter),'charter-803-2026-12-16@4dogsentertainment.com');
 assert.notEqual(calendarUid(charter),calendarUid(bozes));
 assert.equal(charter.slug,'holiday-songs-music-bingo-charter-803-2026-12-16');
 assert.match(calendarDescription(charter),/Survey Showdown/);
 assert.equal(bozes.title,'Holiday Songs Music Bingo');
});
