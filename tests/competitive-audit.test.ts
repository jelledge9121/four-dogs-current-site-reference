import test from 'node:test';
import assert from 'node:assert/strict';
import { isAnalyticsAction } from '../src/lib/analytics-actions';
import { POST } from '../src/pages/api/analytics';

test('engagement actions are allowed without accepting arbitrary form data', () => {
  for (const action of ['venue_partnership_cta','event_detail_view','registration_click','text_club_open','booking_submission_accepted','calendar_venue_copy_success']) assert.equal(isAnalyticsAction(action),true);
  for (const action of ['person@example.com','newsletter_signup_complete','purchase',null,{}]) assert.equal(isAnalyticsAction(action),false);
});
test('server analytics keeps origin and preview isolation checks before forwarding', async () => {
  for (const [host, origin, status] of [['4dogsentertainment.com','https://evil.example',403],['localhost','https://localhost',404]] as const) {
    const url=new URL('https://'+host+'/api/analytics/');
    const request=new Request(url,{method:'POST',headers:{origin},body:'{}'});
    const response=await POST({request,url} as any);
    assert.equal(response.status,status);
  }
});

import fs from 'node:fs';
import { expandCatalog } from '../src/lib/event-system';
import { venues } from '../src/data/venues';
test('approved winter schedule preserves stable IDs and correct public Music Bingo facts', () => {
  const load=(dir:string)=>fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(dir+'/'+f,'utf8')));
  const all=expandCatalog({events:load('src/data/events'),series:load('src/data/series')},venues);
  const wesco=all.find(e=>e.id==='wesco-thursday-karaoke-2026-2026-12-03')!;
  assert.equal(wesco.eventType,'Music Bingo');
  assert.equal(wesco.title,'Taylor Swift & Friends Music Bingo');
  assert.equal(wesco.startTime,'7:00 PM');
  assert.equal(wesco.slug,'taylor-swift-and-friends-music-bingo-wesco-2026-12-03');
  assert.equal(all.find(e=>e.id==='charter-803-2026-12-09')!.title,'Welcome Winter Music Bingo');
});

// Preview and privacy-opted-out traffic must not alter first-party campaign counts.
test('Christmas metrics require eligible production traffic', () => {
  const source=fs.readFileSync('src/scripts/action-tracking.ts','utf8');
  assert.match(source, /if\(metric && analyticsEnabled &&/);
  assert.match(fs.readFileSync('scripts/qa_read_only.py','utf8'), /christmas-bingo\/metrics\//);
});

import { publicRegistrationReleased } from '../src/lib/registration-release';
import { loadRegistrationPolicies } from '../src/lib/registration-availability';
test('unfinished public registration stays closed even if infrastructure is configured', async () => {
 assert.equal(publicRegistrationReleased,false);
 assert.equal(await loadRegistrationPolicies(),null);
 assert.match(fs.readFileSync('src/pages/api/registration.ts','utf8'), /if\(!publicRegistrationReleased \|\| !configured\(\)\) return json/);
});
