import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expandCatalog, eventDescription, EVENT_TAGLINE, publicListingPackage, PUBLIC_LISTING_FIELDS, eventSchema, isPublic, localDateTime, localToday, phase, selectEvents, validateEvents, listingPackage, type Event, type Series } from '../src/lib/event-system.ts';
import type { Venue } from '../src/data/venues.ts';
const load=(dir:string)=>fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(`${dir}/${f}`,'utf8')));
const catalog={events:load('src/data/events'),series:load('src/data/series')};
const venues=JSON.parse(fs.readFileSync('src/data/venues.json','utf8')).venues as Venue[];
const all=expandCatalog(catalog,venues);
const now=new Date('2026-10-18T02:11:33Z');
const sample=all.find(e=>e.id==='wesco-2026-10-20')!;
const mutate=(patch:Partial<Event>)=>({...structuredClone(sample),...patch});
test('The actual migrated catalog validates with unique IDs, stable URLs, and public slots',()=>assert.deepEqual(validateEvents(all,venues),[]));
test('November public events reflect Thanksgiving Week at WesCo and Thanksgiving Eve at Charter and Boze’s',()=>{
 const november=all.filter(e=>e.date.startsWith('2026-11')&&e.publicationStatus==='published');
 assert.equal(november.length,30);
 assert.deepEqual(Object.fromEntries(['the-mill','top-dawg','wesco','charter-803','bozes','aura'].map(id=>[id,november.filter(e=>e.venueId===id).length])),{'the-mill':5,'top-dawg':4,wesco:8,'charter-803':7,bozes:4,aura:2});
 const comedy=november.find(e=>e.id==='the-mill-2026-11-02')!;
 assert.ok(comedy);
 assert.equal(comedy.title,'Comedy Night Trivia');
 assert.equal(comedy.eventType,'Trivia');
 assert.ok(comedy.secondaryCategories?.includes('Comedy'));
 assert.match(comedy.description,/not a stand-up comedy show/);
 assert.equal(comedy.startTime,'7:00 PM');
 assert.equal(comedy.endTime,'9:00 PM');
 assert.equal(comedy.slug,'comedy-night-trivia-the-mill-2026-11-02');
 assert.equal(eventSchema(comedy,venues.find(v=>v.id==='the-mill')!)?.startDate,'2026-11-02T19:00:00-05:00');
 assert.equal(november.find(e=>e.venueId==='wesco'&&e.date==='2026-11-03')?.title,'Harry Potter: Battle for Hogwarts');
 assert.equal(november.find(e=>e.venueId==='aura'&&e.date==='2026-11-05')?.title,'DJ Jimbo’s Master Class Music Bingo');
 for(const id of ['bozes','charter-803']){
  const event=november.find(e=>e.venueId===id&&e.date==='2026-11-25');
  assert.ok(event,`Missing Thanksgiving Eve game night for ${id}`);
  assert.equal(event.title,'Home for the Holidays: Thanksgiving Eve Game Night');
  assert.equal(event.visibility,'public');
  assert.equal(event.publicationStatus,'published');
 }
 assert.ok(!november.some(e=>e.id==='bozes-2026-11-08'));
 const wesco=november.find(e=>e.id==='wesco-2026-11-25')!;
 assert.equal(wesco.date,'2026-11-24');
 assert.equal(wesco.title,'Home for the Holidays: Thanksgiving Week Game Night');
 assert.equal(wesco.slug,'home-for-the-holidays-thanksgiving-eve-game-night-wesco-2026-11-25');
 assert.equal(wesco.status,'rescheduled');
 assert.equal(wesco.previousStartDate,'2026-11-25T19:00:00-05:00');
 assert.match(wesco.description,/Tuesday, November 24/);
 assert.match(wesco.description,/may be adjusted/);
 assert.equal(eventSchema(wesco,venues.find(v=>v.id==='wesco')!)?.startDate,'2026-11-24T19:00:00-05:00');
 assert.match(eventSchema(wesco,venues.find(v=>v.id==='wesco')!)!.eventStatus,/EventRescheduled$/);
 assert.ok(!november.some(e=>e.venueId==='wesco'&&e.date==='2026-11-25'), 'WesCo is not scheduled for Thanksgiving Eve');

 assert.ok(!november.some(e=>e.venueId==='charter-803'&&e.date==='2026-11-26'));
 assert.ok(!november.some(e=>/wrestling/i.test(e.title)));
 assert.equal(november.find(e=>e.venueId==='top-dawg'&&e.date==='2026-11-03')?.endTime,undefined);
});
test('Approved November Mill themes and October 26 Top Dawg throwback theme retain event identity',()=>{
 const checks=[
  ['the-mill-2026-11-16','Are You Smarter Than a Barstool?','Are You Smarter Than a Barstool?','trivia-at-the-mill-the-mill-2026-11-16','7:00 PM'],
  ['the-mill-2026-11-23','Thanksgiving Week Survey Showdown','Survey Showdown','are-you-smarter-than-a-barstool-the-mill-2026-11-23','7:00 PM'],
  ['top-dawg-2026-11-24','90s vs. 2000s: The Ultimate Throwback Music Bingo','Music Bingo','90s-vs-2000s-the-ultimate-throwback-music-bingo-top-dawg-2026-11-24','6:30 PM'],
 ] as const;
 for(const [id,title,type,slug,time] of checks){
  const e=all.find(e=>e.id===id)!;
  assert.ok(e,id);
  assert.equal(e.title,title);
  assert.equal(e.eventType,type);
  assert.equal(e.slug,slug);
  assert.equal(e.startTime,time);
  assert.equal(e.publicationStatus,'published');
  assert.equal(eventSchema(e,venues.find(v=>v.id===e.venueId)!)?.name,title);
 }
 assert.doesNotMatch(all.find(e=>e.id==='top-dawg-2026-11-24')!.description,/Christmas|theme to be announced|no specialty theme/i);
});
test('Owner-approved November WesCo replacements are correctly categorized and keep established URLs',()=>{
 const disney=all.find(e=>e.id==='wesco-010')!;
 assert.equal(disney.title,'Disney Hits & Sing-Alongs Music Bingo');
 assert.equal(disney.eventType,'Music Bingo');
 assert.equal(disney.slug,'american-life-wesco-brew-bowl-2026-11-10');
 assert.equal(disney.startTime,'7:00 PM');
 assert.equal(eventSchema(disney,venues.find(v=>v.id==='wesco')!)?.name,disney.title);
 const plate=all.find(e=>e.id==='wesco-011')!;
 assert.equal(plate.title,"Pass the Plate: Elle's Favorite Things");
 assert.equal(plate.eventType,'Trivia');
 assert.equal(plate.slug,'four-dogs-survey-showdown-wesco-brew-bowl-2026-11-17');
 assert.equal(plate.startTime,'7:00 PM');
});
test('Canceled Family Favorites Tuesday link is preserved while Home for the Holidays replaces it on November 24',()=>{
 const removed=all.find(e=>e.id==='wesco-012')!;
 assert.equal(removed.status,'cancelled');
 assert.equal(removed.slug,'family-favorites-wesco-brew-bowl-2026-11-24');
 assert.equal(removed.publicationStatus,'published');
 const upcoming=selectEvents(all,venues,{now,from:'2026-11-01',to:'2026-11-30'});
 assert.equal(upcoming.length,30); // Includes the October 31 DJ event ending November 1 across the DST transition.
 assert.ok(!upcoming.some(e=>e.id==='wesco-012'));
 assert.equal(selectEvents(all,venues,{now,view:'updates'}).filter(e=>e.id==='wesco-012').length,1);
 assert.match(eventSchema(removed,venues.find(v=>v.id==='wesco')!)!.eventStatus,/EventCancelled$/);
 const replacement=upcoming.find(e=>e.id==='wesco-2026-11-25')!;
 assert.equal(replacement.date,'2026-11-24');
 assert.equal(replacement.startTime,'7:00 PM');
 assert.equal(replacement.status,'rescheduled');
 assert.equal(upcoming.filter(e=>e.venueId==='wesco'&&e.date==='2026-11-24').length,1);
 assert.match(removed.instructions,/separate Home for the Holidays game night/);
 assert.doesNotMatch(removed.instructions,/Do not travel to WesCo for Four Dogs/);
});
test('November 12 Charter 803 owner-approved Survey Showdown remains published at 6:30 PM with original URL',()=>{
 const e=all.find(e=>e.id==='event-026')!;
 assert.equal(e.title,'Four Dogs Survey Showdown');
 assert.equal(e.eventType,'Survey Showdown');
 assert.equal(e.startTime,'6:30 PM');
 assert.equal(e.venueId,'charter-803');
 assert.equal(e.slug,'four-dogs-survey-showdown-2026-11-12');
 assert.equal(e.publicationStatus,'published');
 assert.match(e.description,/most popular answers/i);
});
test('Upcoming listings exclude July, August, September, and expired October dates',()=>assert.ok(selectEvents(all,venues,{now}).every(e=>e.date>='2026-10-17')));
test('Chronology uses timestamps across noon, PM, and overnight events',()=>{const morning=mutate({id:'m',slug:'m',startTime:'11:00 AM'}),evening=mutate({id:'e',slug:'e',startTime:'6:00 PM',endTime:'8:00 PM'});assert.deepEqual(selectEvents([evening,morning],venues,{now}).map(e=>e.id),['m','e']);});
test('An event remains live until its scheduled end, then expires exactly at the end',()=>{assert.equal(phase(sample,new Date('2026-10-21T00:59:59Z')),'live');assert.equal(phase(sample,new Date('2026-10-21T01:00:00Z')),'completed');});
test('Unknown durations never produce an invented completed time or schema endDate',()=>{const e=mutate({endTime:undefined});assert.equal(phase(e,new Date('2026-10-21T02:00:00Z')),'live');assert.equal(phase(e,new Date('2026-10-21T04:00:00Z')),'past-date');assert.ok(!('endDate' in eventSchema(e,venues.find(v=>v.id===e.venueId)!)!));});
test('Time zone dates use New York rather than UTC or visitor location',()=>assert.equal(localToday(new Date('2026-10-18T02:11:33Z')),'2026-10-17'));
test('Fall DST switches from -04:00 to -05:00',()=>{assert.equal(localDateTime('2026-10-29','7:30 PM').offset,'-04:00');assert.equal(localDateTime('2026-11-05','7:30 PM').offset,'-05:00');});
test('Spring DST switches and rejects nonexistent local times',()=>{assert.equal(localDateTime('2027-03-13','7:00 PM').offset,'-05:00');assert.equal(localDateTime('2027-03-14','7:00 PM').offset,'-04:00');assert.throws(()=>localDateTime('2027-03-14','2:30 AM'));});
test('Ambiguous fall-back times require an explicit choice',()=>{assert.throws(()=>localDateTime('2026-11-01','1:30 AM'));assert.equal(localDateTime('2026-11-01','1:30 AM','earlier').offset,'-04:00');assert.equal(localDateTime('2026-11-01','1:30 AM','later').offset,'-05:00');});
test('Overnight events survive midnight and the fall-back transition',()=>{const e=mutate({date:'2026-10-31',startTime:'7:00 PM',endDate:'2026-11-01',endTime:'2:00 AM'});assert.equal(phase(e,new Date('2026-11-01T06:59:59Z')),'live');assert.equal(phase(e,new Date('2026-11-01T07:00:00Z')),'completed');});
test('Canceled and postponed records leave upcoming lists but preserve status and original date',()=>{for(const status of ['cancelled','postponed'] as const){const e=mutate({status});assert.equal(selectEvents([e],venues,{now}).length,0);assert.equal(selectEvents([e],venues,{now,view:'updates'}).length,1);const s=eventSchema(e,venues.find(v=>v.id===e.venueId)!)!;assert.equal(s.startDate,'2026-10-20T19:00:00-04:00');assert.match(s.eventStatus,status==='cancelled'?/EventCancelled$/:/EventPostponed$/);}});
test('Rescheduling preserves canonical URL and includes previousStartDate',()=>{const e=mutate({status:'rescheduled',date:'2026-10-23',previousStartDate:'2026-10-20T19:00:00-04:00'});const s=eventSchema(e,venues.find(v=>v.id===e.venueId)!)!;assert.match(s.url,new RegExp(sample.slug));assert.equal(s.previousStartDate,e.previousStartDate);assert.equal(s.startDate,'2026-10-23T19:00:00-04:00');});
test('Venue and city filters only return actual matching locations',()=>{assert.ok(selectEvents(all,venues,{now,city:'Cayce'}).every(e=>e.venueId==='wesco'));assert.ok(selectEvents(all,venues,{now,venue:'black-sheep'}).every(e=>e.venueId==='black-sheep'));assert.equal(selectEvents(all,venues,{now,city:'Irmo'}).length,0);});
test('ticket discovery includes explicit ticket records without inventing a structured price', () => {
  const window = { now: new Date('2026-11-20T17:00:00Z'), from: '2026-11-20', to: '2026-12-19' };
  const paid = selectEvents(all, venues, { ...window, price: 'paid' });
  assert.ok(!paid.some(event => event.id === 'charter-803-2026-12-17'));

  const free = selectEvents(all, venues, { ...window, price: 'free' });
  assert.ok(free.some(event => event.id === 'charter-803-2026-12-17'));
  assert.ok(free.length > 0 && free.every(event => event.admission.verified && event.admission.kind === 'free'));
});
test('Drafts, private records, and unresolved conflicts stay out of public surfaces',()=>{for(const e of [mutate({visibility:'private'}),mutate({publicationStatus:'draft'}),mutate({publicationStatus:'review'})]){assert.equal(selectEvents([e],venues,{now}).length,0);assert.equal(eventSchema(e,venues[0]),null);assert.throws(()=>listingPackage(e,venues[0]));}});
test('Recurring generation stops at the confirmed agreement and produces four Aura dates',()=>{const generated=all.filter(e=>e.seriesId==='aura-thursday-trial-2026');assert.deepEqual(generated.map(e=>e.date),['2026-10-22','2026-10-29','2026-11-05','2026-11-12']);assert.throws(()=>expandCatalog({events:[],series:[{...catalog.series[0],confirmedThrough:''}]},venues));});
test('Recurring exceptions handle skip, cancellation, venue change, and rescheduling without changing identity',()=>{const s=structuredClone(catalog.series[0]) as Series;s.excludedDates=['2026-10-29'];s.overrides=[{originalDate:'2026-10-22',changes:{status:'cancelled'}},{originalDate:'2026-11-05',changes:{venueId:'charter-803',date:'2026-11-06',status:'rescheduled',previousStartDate:'2026-11-05T19:30:00-05:00'}}];const out=expandCatalog({events:[],series:[s]},venues);assert.equal(out.length,3);assert.equal(out[0].status,'cancelled');assert.equal(out[1].date,'2026-11-06');assert.equal(out[1].venueId,'charter-803');assert.ok(out[1].slug.startsWith('2026-11-05'));});
test('Missing dates, unknown venues, false pricing, duplicates, and invalid end times fail validation',()=>{for(const patch of [{date:''},{venueId:'missing'},{endTime:'5:00 PM'},{admission:{kind:'free',verified:false}}] as Partial<Event>[]){assert.ok(validateEvents([mutate(patch)],venues).length);}assert.ok(validateEvents([sample,sample],venues).length);});
test('Murder mystery has the verified venue, $25 offer, exact local time, and no placeholder end',()=>{const e=all.find(e=>e.id==='charter-2026-10-30')!;const s=eventSchema(e,venues.find(v=>v.id===e.venueId)!)!;assert.equal(s.location.name,'Black Sheep Bourbon Society');assert.equal(s.startDate,'2026-10-30T19:30:00-04:00');assert.equal(s.offers?.price,25);assert.equal(s.organizer.name,'Four Dogs Entertainment LLC');assert.equal(s.endDate,undefined);});
test('Unknown admission generates no invented Offer, and listing exports contain no host field',()=>{const s=eventSchema(mutate({admission:{kind:'unknown'}}),venues.find(v=>v.id===sample.venueId)!)!;assert.equal(s.offers,undefined);const p=listingPackage(mutate({assignedHost:'INTERNAL ONLY'}),venues[0]);assert.ok(!JSON.stringify(p).includes('INTERNAL ONLY'));});
test('Stored content contains public copy only, with no private clients or staffing assignments',()=>{assert.ok(catalog.events.every(e=>e.visibility==='public'&&!e.assignedHost));assert.ok(catalog.series.every(s=>s.template.visibility==='public'&&!s.template.assignedHost));});
test('Unverified venue addresses and unconfirmed start times need explicit TBA marker',()=>{
 assert.ok(validateEvents([sample],venues.map(v=>({...v,addressVerified:false}))).length);
 assert.ok(validateEvents([mutate({startTime:undefined,endTime:undefined})],venues).length);
 const tba=mutate({startTime:'',endTime:'',timeTba:true});
 assert.deepEqual(validateEvents([tba],venues),[]);
 assert.equal(eventSchema(tba,venues.find(v=>v.id===sample.venueId)!)?.startDate,tba.date);
 assert.ok(validateEvents([mutate({startTime:'7:00 PM',endTime:'10:00 PM',timeTba:true})],venues).length);
});
test('Duplicate or out-of-agreement recurrence overrides are rejected',()=>{const s=structuredClone(catalog.series[0]) as Series;s.overrides=[{originalDate:'2026-10-22',changes:{}},{originalDate:'2026-10-22',changes:{}}];assert.throws(()=>expandCatalog({events:[],series:[s]},venues));s.overrides=[{originalDate:'2026-11-19',changes:{}}];assert.throws(()=>expandCatalog({events:[],series:[s]},venues));});
test('External listing packages explicitly carry cancellation and rescheduling status',()=>{assert.equal(listingPackage(mutate({status:'cancelled'}),venues[0]).eventStatus,'cancelled');const p=listingPackage(mutate({status:'rescheduled',previousStartDate:'2026-10-18T19:00:00-04:00'}),venues[0]);assert.equal(p.eventStatus,'rescheduled');assert.ok(p.previousStartDate);});
test('Recording a successful external update stays current after the editor stamps its save',()=>{
 const venue=venues.find(v=>v.id===sample.venueId)!;
 const revision=listingPackage(sample,venue).listingRevision;
 const saved=mutate({lastUpdated:'2026-10-19T12:00:00Z',externalListings:[{platform:'Community calendar',status:'current',syncedRevision:revision}]});
 assert.equal(listingPackage(saved,venue).externalListings[0].needsUpdate,false);
});
test('A shared venue correction flags previously synchronized listings',()=>{
 const venue=venues.find(v=>v.id===sample.venueId)!;
 const revision=listingPackage(sample,venue).listingRevision;
 const saved=mutate({externalListings:[{platform:'Community calendar',status:'current',syncedRevision:revision}]});
 assert.equal(listingPackage(saved,{...venue,address:'A corrected verified street address'}).externalListings[0].needsUpdate,true);
});
test('Admission and status corrections flag external updates while staffing remains excluded',()=>{
 const venue=venues.find(v=>v.id===sample.venueId)!;
 const revision=listingPackage(sample,venue).listingRevision;
 assert.notEqual(listingPackage(mutate({status:'cancelled'}),venue).listingRevision,revision);
 assert.notEqual(listingPackage(mutate({admission:{kind:'paid',verified:true,price:10,currency:'USD'}}),venue).listingRevision,revision);
 assert.equal(listingPackage(mutate({assignedHost:'PRIVATE'}),venue).listingRevision,revision);
});

test('Published events with unknown admission require explicit review and emit no offer',()=>{
 const unknown=mutate({admission:{kind:'unknown'}});
 assert.ok(validateEvents([unknown],venues).length);
 unknown.admission.reviewNote='Confirm ticket terms with the organizer.';
 assert.deepEqual(validateEvents([unknown],venues),[]);
 assert.equal(eventSchema(unknown,venues.find(v=>v.id===unknown.venueId)!)?.offers,undefined);
});
test('Paid records require an event ticket link and a positive finite price',()=>{
 const admission={kind:'paid',verified:true,price:10,currency:'USD'} as const;
 assert.ok(validateEvents([mutate({admission,registrationUrl:undefined})],venues).length);
 for(const price of [0,-1,NaN]) assert.ok(validateEvents([mutate({admission:{...admission,price},registrationUrl:'https://example.org/tickets'})],venues).length);
});
test('December 17 Soda City Serenade event has its own page, free admission and embedded registration',()=>{
 const e=all.find(e=>e.id==='charter-803-2026-12-17')!;
 assert.ok(e);
 assert.equal(e.date,'2026-12-17');
 assert.equal(e.venueId,'charter-803');
 assert.equal(e.eventType,'Music Bingo');
 assert.equal(e.startTime,'7:00 PM');
 assert.equal(e.endTime,'9:30 PM');
 assert.equal(e.registrationUrl,'https://4dogsentertainment.com/events/live-music-bingo-soda-city-serenade-charter-803-2026-12-17/#registration');
 assert.equal(e.publicationStatus,'published');
 assert.equal(e.admission.price,0);
 assert.match(e.admission.note||'',/advance registration required/i);
 assert.equal(eventSchema(e,venues.find(v=>v.id===e.venueId)!)?.startDate,'2026-12-17T19:00:00-05:00');
 assert.equal(eventSchema(e,venues.find(v=>v.id===e.venueId)!)?.endDate,'2026-12-17T21:30:00-05:00');
 const detail = fs.readFileSync('src/pages/events/[slug].astro','utf8');
 assert.ok(detail.includes('href={registrationHref(event)}'));
 assert.doesNotMatch(detail,/TicketTailorWidget|all-tickets/);
});


test('Aura four trial nights use their confirmed themes and retain stable recurrence URLs',()=>{
 const expected=[['2026-10-22','College Hits: Throughout the Years Music Bingo'],['2026-10-29','Spooky Vibes Music Bingo'],['2026-11-05','DJ Jimbo’s Master Class Music Bingo'],['2026-11-12','Screen Time Music Bingo']];
 for(const [date,title] of expected){const e=all.find(e=>e.venueId==='aura'&&e.date===date)!;assert.ok(e);assert.equal(e.title,title);assert.equal(e.eventType,'Music Bingo');assert.equal(e.slug,`${date}-aura-thursday-trial-2026`);assert.equal(e.startTime,date==='2026-10-22'?'7:30 PM':'7:00 PM');assert.equal(e.endTime,'9:30 PM');assert.equal(eventSchema(e,venues.find(v=>v.id==='aura')!)?.startDate,`${date}T${date==='2026-10-22'?'19:30':'19:00'}:00${date<'2026-11-01'?'-04:00':'-05:00'}`);}
 assert.equal(all.filter(e=>e.venueId==='aura'&&e.seriesId).length,4);
});
test('WesCo Spooky Music Bingo reuses the dated event ID and Harry Potter Trivia remains stable',()=>{
 const spooky=all.find(e=>e.id==='wesco-2026-10-27')!;assert.equal(spooky.slug,'spooky-music-bingo-wesco-2026-10-27');assert.equal(spooky.publicationStatus,'published');assert.equal(spooky.eventType,'Music Bingo');assert.equal(spooky.startTime,'7:00 PM');
 const harry=all.find(e=>e.id==='wesco-009')!;assert.equal(harry.slug,'food-drinks-famous-flavors-wesco-brew-bowl-2026-11-03');assert.equal(harry.title,'Harry Potter: Battle for Hogwarts');assert.equal(harry.eventType,'Trivia');assert.match(harry.description,/Hogwarts/);
});
test('WesCo Thursday Music Bingo replaces upcoming Karaoke while preserving the past',()=>{
 const series=all.filter(e=>e.seriesId==='wesco-thursday-karaoke-2026');
 const past=series.filter(e=>e.date<'2026-11-19');
 assert.deepEqual(past.map(e=>e.date),['2026-10-22','2026-10-29','2026-11-05','2026-11-12']);
 assert.ok(past.every(e=>e.eventType==='Karaoke'&&e.startTime==='7:00 PM'&&e.endTime==='10:00 PM'));
 const approved=[
  ['2026-11-19','90s vs. 2000s: The Ultimate Throwback Music Bingo','90s-vs-2000s-the-ultimate-throwback-music-bingo-wesco-2026-11-19'],
  ['2026-12-03','Taylor Swift & Friends Music Bingo','taylor-swift-and-friends-music-bingo-wesco-2026-12-03'],
  ['2026-12-10','1980s vs. 1990s Music Bingo','1980s-vs-1990s-music-bingo-wesco-2026-12-10'],
  ['2026-12-17','Christmas Music Bingo','christmas-music-bingo-wesco-2026-12-17']
 ];
 assert.equal(series.filter(e=>e.date>='2026-11-19').length,4);
 const redirects=fs.readFileSync('public/_redirects','utf8');
 for(const [date,title,slug] of approved){
   const matching=all.filter(e=>e.venueId==='wesco'&&e.date===date);
   assert.equal(matching.length,1,'No duplicate event on '+date);
   const e=matching[0];
   assert.equal(e.id,'wesco-thursday-karaoke-2026-'+date);
   assert.equal(e.slug,slug);assert.equal(e.title,title);assert.equal(e.eventType,'Music Bingo');
   assert.equal(e.startTime,'7:00 PM');assert.equal(e.endTime,'');assert.equal(e.timeTba,false);
   assert.ok(e.description.includes('We play song clips. If you hear a song on your card, mark it and play for bingo.'));
   const schema=eventSchema(e,venues.find(v=>v.id==='wesco')!)!;
   assert.equal(schema.name,title);assert.equal(schema.startDate,date+'T19:00:00-05:00');assert.equal(schema.endDate,undefined);
   assert.ok(!JSON.stringify(schema).includes('Karaoke'));
   assert.ok(!JSON.stringify(e).includes('10:00'));
   assert.ok(e.instructions.includes('starts at 7:00 PM Eastern'));
   assert.ok(!e.instructions.includes('Start time to be announced'));
   for(const suffix of ['', '/']){
      const old='/events/'+date+'-wesco-thursday-karaoke-2026'+suffix;
      assert.ok(redirects.includes(old+' /events/'+slug+'/ 301'));
   }
 }
 assert.ok(!all.some(e=>e.venueId==='wesco'&&e.date==='2026-11-26'&&e.status==='scheduled'));
 assert.equal(all.filter(e=>e.venueId==='wesco'&&e.date>='2026-11-19'&&e.eventType==='Karaoke').length,0);
 const charter=all.find(e=>e.id==='charter-803-2026-12-17')!;
 assert.equal(charter.venueId,'charter-803');
 assert.equal(charter.title,'Live Music Bingo featuring Soda City Serenade');
});

test('December calendar contains the approved public lineup without duplicates or private bookings',()=>{
 const december=all.filter(e=>e.date.startsWith('2026-12')&&e.visibility==='public'&&e.publicationStatus==='published');
 assert.equal(december.length,30);
 for(const venue of ['top-dawg','wesco','bozes','charter-803','the-mill']){
  const dates=december.filter(e=>e.venueId===venue).map(e=>e.date+'|'+e.startTime);
  assert.equal(new Set(dates).size,dates.length,`Duplicate public slot for ${venue}`);
 }
 for(const [venue,date,title] of [
  ['top-dawg','2026-12-29','Best of 2026 Trivia'],
  ['wesco','2026-12-01','Friends Trivia'],
  ['wesco','2026-12-29',"Name That Tune & Finish the Lyric Trivia: New Year's Edition"],
  ['bozes','2026-12-02','Welcome Winter Music Bingo'],
  ['charter-803','2026-12-02','Justin Bieber & Friends Music Bingo'],
  ['charter-803','2026-12-23','Seinfeld Trivia: A Festivus for the Rest of Us!'],
  ['charter-803','2026-12-30','Countdown to Midnight Music Bingo'],
  ['charter-803','2026-12-10','Doggone Pricey'],
  ['the-mill','2026-12-21',"Home for the Holidays: '80s, '90s & 2000s Trivia"],
  ['the-mill','2026-12-28','Best of 2026 Trivia'],
 ]) assert.equal(december.find(e=>e.venueId===venue&&e.date===date)?.title,title);
 assert.ok(!december.some(e=>['2026-12-05','2026-12-06','2026-12-12','2026-12-18'].includes(e.date)));
 assert.ok(!december.some(e=>e.date==='2026-12-19'));
 assert.ok(!december.some(e=>['2026-12-24','2026-12-31'].includes(e.date)));
 const charter=december.find(e=>e.venueId==='charter-803'&&e.date==='2026-12-23')!;
 assert.equal(charter.theme,'Seinfeld Trivia: A Festivus for the Rest of Us!');
 assert.equal(charter.eventType,'Trivia');
 const redirectText=fs.readFileSync('public/_redirects','utf8');
 for(const suffix of ['', '/']){
  assert.ok(redirectText.includes(`/events/music-bingo-charter-803-2026-12-23${suffix} /events/${charter.slug}/ 301`));
 }
 assert.doesNotMatch(charter.title,/TBD|Disney|Christmas/i);
 for(const [id,slug,oldSlug] of [
  ['wesco-2026-12-29','name-that-tune-finish-the-lyric-trivia-new-years-edition-wesco-2026-12-29','new-years-party-hits-music-bingo-wesco-2026-12-29'],
  ['the-mill-2026-12-21','home-for-the-holidays-80s-90s-2000s-trivia-the-mill-2026-12-21','are-you-smarter-than-a-barstool-christmas-edition-the-mill-2026-12-21'],
 ]){
  const event=december.find(e=>e.id===id)!;
  assert.equal(event.eventType,'Trivia');
  assert.equal(event.theme,event.title);
  assert.equal(event.slug,slug);
  assert.equal(event.startTime,'7:00 PM');
  assert.equal(event.endTime,'9:00 PM');
  assert.equal(event.admission.kind,'free');
  for(const suffix of ['', '/']) assert.ok(redirectText.includes('/events/'+oldSlug+suffix+' /events/'+slug+'/ 301'));
 }

});


test('October 29 corrections preserve date/venue identities, accurate schema, and legacy redirects',()=>{
 const rows=fs.readFileSync('public/_redirects','utf8').split('\n').filter(l=>l.startsWith('/')).map(l=>l.trim().split(/\s+/));
 const oldPaths=[
  ['charter-803-2026-11-05','the-reunion-show-reality-tv-trivia-charter-803-2026-11-05'],
  ['charter-803-2026-11-05','are-you-smarter-than-a-barstool-charter-803-2026-11-05'],
  ['bozes-2026-11-11','nascar-champions-legends-carolina-racing-bozes-2026-11-11'],
  ['the-mill-2026-11-02','are-you-smarter-than-a-barstool-the-mill-2026-11-02'],
  ['top-dawg-2026-11-24','too-soon-for-christmas-music-bingo-top-dawg-2026-11-24'],
 ];
 for(const [id,oldSlug] of oldPaths){
  const e=all.find(e=>e.id===id)!;
  for(const suffix of ['', '/'])assert.ok(rows.some(([from,to,code])=>from===`/events/${oldSlug}${suffix}`&&to===`/events/${e.slug}/`&&code==='301'));
  assert.equal(all.filter(x=>x.date===e.date&&x.venueId===e.venueId&&x.status==='scheduled').length,1);
  assert.equal(eventSchema(e,venues.find(v=>v.id===e.venueId)!)?.name,e.title);
 }
 const scifi=all.find(e=>e.id==='charter-803-2026-11-05')!;
 assert.equal(scifi.title,'SCI-FI LEGENDS: The Ultimate Sci-Fi Trivia Night');
 assert.equal(scifi.theme,'SCI-FI LEGENDS');
 assert.equal(scifi.slug,'the-reunion-the-ultimate-reality-tv-trivia-night-charter-803-2026-11-05'); // Preserve shared event URL.
 assert.equal(scifi.startTime,'6:30 PM');
 assert.equal(scifi.venueId,'charter-803');
 for(const franchise of ['Star Trek','Star Wars','Back to the Future','Jurassic Park','Doctor Who','X-Men','The X-Files'])assert.ok(scifi.description.includes(franchise));
 assert.match(scifi.description,/Sir Patrick Stewart/);
 assert.match(scifi.description,/Captain Jean-Luc Picard and Professor X/);
 assert.match(scifi.description,/Join Joey/);
 assert.match(scifi.description,/compete for prizes/);
 assert.match(scifi.instructions,/Message Charter 803 directly to reserve your table/);
 assert.match(scifi.seoTitle || '',/SCI-FI LEGENDS/);
 assert.match(scifi.metaDescription || '',/SCI-FI LEGENDS/);
 assert.doesNotMatch([scifi.title,scifi.theme,scifi.shortDescription,scifi.description,scifi.instructions,scifi.seoTitle,scifi.metaDescription].join(' '),/THE REUNION|Reality TV|Stranger Things|Housewives|Vanderpump|Southern Charm|Love Island|The Traitors|Survivor/i);
 assert.equal(eventSchema(scifi,venues.find(v=>v.id==='charter-803')!)?.startDate,'2026-11-05T18:30:00-05:00');
 const showdown=all.find(e=>e.id==='bozes-2026-11-11')!;
 assert.equal(showdown.title,'Four Dogs Survey Showdown');assert.equal(showdown.eventType,'Survey Showdown');assert.doesNotMatch(JSON.stringify(showdown),/NASCAR/i);
 const rock=all.find(e=>e.id==='bozes-2026-11-18')!;
 assert.equal(rock.title,'Amplified: The Ultimate Rock Bingo Night');assert.match(rock.description,/1970s and 1980s rock, including Yacht Rock/);
 const halloween=all.find(e=>e.id==='bozes-2026-10-31')!;
 const schema=eventSchema(halloween,venues.find(v=>v.id==='bozes')!)!;
 assert.equal(schema.startDate,'2026-10-31T19:00:00-04:00');assert.equal(schema.endDate,'2026-11-01T02:00:00-05:00');
});

test('Retired Aura no longer appears as a current partner but its historical SEO pages remain',()=>{
 const aura=venues.find(v=>v.id==='aura')!;
 assert.ok(aura);
 assert.equal(aura.active,false);
 assert.equal(aura.slug,'aura-kitchen-bar-music-bingo-columbia-sc');
 const history=all.filter(e=>e.venueId===aura.id).sort((a,b)=>a.date.localeCompare(b.date));
 assert.deepEqual(history.map(e=>e.date),['2026-10-22','2026-10-29','2026-11-05','2026-11-12']);
 assert.ok(history.every(e=>e.publicationStatus==='published'&&e.visibility==='public'));
 const now=new Date('2026-11-20T18:00:00Z');
 assert.ok(!selectEvents(all,venues,{now}).some(e=>e.venueId===aura.id));
 assert.equal(selectEvents(all,venues,{view:'archive',now,venue:'aura'}).length,4);
 const venuePage=fs.readFileSync('src/pages/venues/[slug].astro','utf8');
 const eventsPage=fs.readFileSync('src/pages/events/index.astro','utf8');
 const gallery=fs.readFileSync('src/data/gallery.ts','utf8');
 assert.match(venuePage,/Past Four Dogs Music Bingo at/);
 assert.match(venuePage,/The Music Bingo trial has ended/);
 assert.match(venuePage,/View the four past event listings/);
 assert.match(eventsPage,/visibleVenues=venues\.filter\(v=>v\.active/);
 assert.doesNotMatch(gallery,/music-bingo-aura-trophy-winner/);
});

test('verified sold-out state follows the same ticket record into schema and distribution', () => {
  const source = all.find(event => event.id === 'charter-2026-10-30')!;
  const venue = venues.find(item => item.id === source.venueId)!;
  const initial = listingPackage(source, venue);
  const changed = {...source, admission: {...source.admission, soldOut:true}, externalListings:[
    {platform:'example',status:'current',syncedRevision:initial.listingRevision}
  ]};
  assert.deepEqual(validateEvents([changed], venues), []);
  assert.equal(eventSchema(changed,venue)?.offers?.availability,'https://schema.org/SoldOut');
  const sold = listingPackage(changed,venue);
  assert.equal(sold.soldOut,true);
  assert.equal(sold.ticketed,true);
  assert.equal(sold.ticketUrl,undefined);
  assert.match(sold.admission,/^Sold out/);
  assert.equal(listingPackage(changed,venue).externalListings[0].needsUpdate,true);
  assert.ok(validateEvents([mutate({admission:{kind:'free',verified:true,soldOut:true}})],venues).length);
});

test('the updates calendar includes an upcoming reschedule and excludes an ended reschedule', () => {
  const event = mutate({status:'rescheduled',previousStartDate:'2026-10-19T19:00:00-04:00'});
  assert.deepEqual(selectEvents([event],venues,{view:'updates',now}),[event]);
  assert.deepEqual(selectEvents([event],venues,{view:'updates',now:new Date('2026-10-25T12:00Z')}),[]);
});

test('Matchmas retains its identity, is postponed, and cannot solicit tickets',()=>{
 const e=all.find(e=>e.id==='charter-803-2026-12-03')!;
 const v=venues.find(v=>v.id===e.venueId)!;
 const before=new Date('2026-11-30T19:34:00Z');
 assert.equal(e.status,'postponed'); assert.equal(e.date,'2026-12-03'); assert.equal(e.startTime,'7:00 PM'); assert.equal(e.endTime,'9:00 PM'); assert.equal(e.previousStartDate,undefined);
 assert.equal(e.slug,'doggone-matchmas-holiday-singles-social-charter-803-2026-12-03');
 assert.equal(e.statusNotice,"Doggone Matchmas has been postponed. All registered guests will receive a full refund shortly. We look forward to announcing a new date in the future.");
 assert.ok(!selectEvents(all,venues,{now:before}).some(x=>x.id===e.id));
 assert.ok(selectEvents(all,venues,{now:before,view:'updates'}).some(x=>x.id===e.id));
 const schema=eventSchema(e,v)!; assert.equal(schema.eventStatus,'https://schema.org/EventPostponed'); assert.equal(schema.startDate,'2026-12-03T19:00:00-05:00'); assert.equal(schema.offers,undefined); assert.ok(schema.description.startsWith(e.statusNotice!));
 const listing=listingPackage(e,v); assert.equal(listing.ticketUrl,undefined); assert.equal(listing.eventStatus,'postponed'); assert.equal(listing.statusNotice,e.statusNotice); assert.ok(!JSON.stringify(listing).includes(e.registrationUrl!));
});


test('Public revision identifies public facts without exposing staff observations', () => {
 const venue = venues.find(v=>v.id===sample.venueId)!;
 const initial = publicListingPackage(sample,venue) as Record<string, unknown>;
 assert.match(String(initial.listingRevision), /^sha256:[a-f0-9]{64}$/);
 assert.equal(initial.listingRevision, listingPackage(sample,venue).listingRevision);
 const privateEdit = mutate({assignedHost:'PRIVATE HOST', reviewReason:'PRIVATE REVIEW', lastUpdated:'2026-12-11', externalListings:[{platform:'Private tracker',status:'needs-review',notes:'PRIVATE NOTES'}]});
 assert.equal((publicListingPackage(privateEdit,venue) as Record<string, unknown>).listingRevision,initial.listingRevision);
 assert.notEqual((publicListingPackage(mutate({title:sample.title+' corrected'}),venue) as Record<string, unknown>).listingRevision,initial.listingRevision);
});

test('Public feed preserves explicitly unconfirmed event times without inventing an instant', () => {
 const event = all.find(e=>e.id==='charter-803-2027-01-28')!;
 const venue = venues.find(v=>v.id===event.venueId)!;
 const output = publicListingPackage(event,venue);
 assert.equal(output.timeTba,true);
 assert.equal(output.date,'2027-01-28');
 assert.equal(output.start,'2027-01-28');
 assert.equal(output.end,'Not confirmed');
 assert.match(output.listingRevision,/^sha256:[a-f0-9]{64}$/);
 assert.equal('timeTba' in publicListingPackage(sample,venues.find(v=>v.id===sample.venueId)!),false);
});

test('Public event packages allow only distribution fields, while staff tracking remains available', () => {
 const e = mutate({assignedHost:'FICTIONAL HOST', reviewReason:'FICTIONAL REVIEW', admission:{kind:'unknown',reviewNote:'FICTIONAL ADMISSION NOTE'}, externalListings:[{platform:'Fictional calendar',url:'https://example.com/event',status:'needs-review',checkedAt:'2026-12-01',syncedRevision:'FICTIONAL REVISION',notes:'FICTIONAL INTERNAL NOTE: call the producer'}]});
 const venue = venues.find(v=>v.id===e.venueId)!;
 const output = publicListingPackage(e,venue);
 assert.deepEqual(Object.keys(output).sort(), PUBLIC_LISTING_FIELDS.filter(field=>field in listingPackage(e,venue)).sort());
 assert.doesNotMatch(JSON.stringify(output), /FICTIONAL|externalListings|needsUpdate|syncedRevision|reviewNote|reviewReason/);
 assert.equal(listingPackage(e,venue).externalListings[0].notes, 'FICTIONAL INTERNAL NOTE: call the producer');
 assert.equal(listingPackage(e,venue).externalListings[0].needsUpdate,true);
});

test('Every promotional body and syndicated copy includes the exact tagline once independently of the footer', () => {
 for(const event of all.filter(e=>isPublic(e) && !['cancelled','postponed'].includes(e.status))) {
  const venue=venues.find(v=>v.id===event.venueId)!;
  for(const description of [eventDescription(event),publicListingPackage(event,venue).description,eventSchema(event,venue)?.description]) {
   if(!description) continue;
   assert.equal(String(description).split(EVENT_TAGLINE).length-1,1,event.id);
  }
 }
 const duplicate=mutate({description:"A fictional game. Bring your people. We'll bring the Doggone Good Time.\n\n"+EVENT_TAGLINE});
 assert.equal(eventDescription(duplicate), 'A fictional game.\n\n'+EVENT_TAGLINE);
});

test('Cancellation and postponement copy stays factual and unchanged', () => {
 for(const status of ['cancelled','postponed'] as const) {
  const event=mutate({status,description:'This event is unavailable. Check for an update.'});
  assert.equal(eventDescription(event),event.description);
  assert.doesNotMatch(String(publicListingPackage(event,venues[0]).description),/Doggone Good Time/);
 }
});

test('December reconciliation preserves approved facts, shared URLs and independent events',()=>{
 const find=(id:string)=>all.find(e=>e.id===id)!;
 const disney=find('wesco-014'),mcu=find('wesco-015');
 assert.equal(disney.title,'Disney Trivia'); assert.equal(disney.startTime,'7:00 PM');
 assert.equal(disney.slug,'music-through-the-decades-wesco-brew-bowl-2026-12-08');
 assert.equal(mcu.title,'MCU Trivia: Countdown to Doomsday'); assert.equal(mcu.startTime,'7:00 PM');
 const bingo=find('charter-803-2026-12-17'),venue=venues.find(v=>v.id==='charter-803')!;
 assert.equal(bingo.endTime,'9:30 PM'); assert.equal(bingo.registrationUrl,'https://4dogsentertainment.com/events/live-music-bingo-soda-city-serenade-charter-803-2026-12-17/#registration');
 assert.equal(bingo.admission.price,0); assert.match(bingo.admission.note!,/advance registration required/i); assert.equal(venue.zip,'29072');
 const pricey=find('charter-803-2026-12-10'); assert.equal(pricey.admission.kind,'unknown');
 assert.match(pricey.description,/guess the prices/i); assert.match(pricey.instructions,/803\) 879-4945/);
 assert.equal(eventSchema(pricey,venue)?.offers,undefined);
 assert.match(publicListingPackage(pricey,venue).admission,/not been confirmed/);
 const showdown=find('charter-803-2026-12-16'); assert.equal(showdown.title,'Four Dogs Survey Showdown');
 assert.equal(showdown.slug,'holiday-songs-music-bingo-charter-803-2026-12-16');
 assert.equal(find('bozes-2026-12-16').title,'Holiday Songs Music Bingo');
 for(const e of all.filter(e=>e.date>='2026-12-07'&&e.status==='scheduled'&&e.admission.verified&&e.admission.kind==='free'))
  assert.doesNotMatch(e.instructions,/seating, admission/);
});
