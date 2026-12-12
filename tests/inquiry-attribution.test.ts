import assert from 'node:assert/strict';
import { test } from 'node:test';
import { observeTouch, restoreAcquisition, updateAcquisition } from '../src/lib/inquiry-attribution';
const root = 'https://4dogsentertainment.com';
function visit(path: string, query = '', referrer = '') {
  return observeTouch(new URL(root+path+query),new URL(root+path),referrer);
}
test('first visit and latest attributable source survive internal navigation and direct returns', () => {
  let state = updateAcquisition(undefined,visit('/weddings/','','https://www.google.com/search?q=private'));
  assert.deepEqual(state?.first,{page:'/weddings/',referrer:'google.com',channel:'organic search'});
  state = updateAcquisition(state, visit('/booking/','?utm_source=facebook',root+'/weddings/'));
  assert.deepEqual(state?.latest,state?.first);
  state = updateAcquisition(state,visit('/events/','?utm_source=mailerlite&utm_medium=email&utm_campaign=newsletter&utm_content=post'));
  state = updateAcquisition(state,visit('/'));
  assert.equal(state?.first.page,'/weddings/');
  assert.equal(state?.latest?.utm_source,'mailerlite');
  assert.equal(state?.latest?.page,'/events/');
  assert.deepEqual(restoreAcquisition(JSON.stringify(state)),state);
});
test('direct, absent, social, paid, campaign and external referral evidence remain distinct', () => {
  assert.equal(updateAcquisition(undefined,visit('/'))?.latest,undefined);
  assert.equal(visit('/','?utm_medium=organic')?.channel,'campaign');
  assert.equal(visit('/','?fbclid=example')?.channel,'campaign');
  assert.equal(visit('/','?gclid=example')?.channel,'paid');
  assert.equal(visit('/','?utm_medium=organic&utm_source=bing')?.channel,'organic search');
  for (const host of ['mail.google.com','docs.google.com','www.google.com.example.org']) {
    assert.equal(visit('/','','https://'+host+'/')?.channel,'referral');
  }
  assert.equal(visit('/','','https://www.4dogsentertainment.com/events/'),undefined);
});
test('private routes, arbitrary labels, click values and referrer paths stay out of attribution', () => {
  assert.equal(visit('/register/test/'),undefined);
  const touch=visit('/','?utm_source=google&utm_source=bing&utm_campaign=some-person&utm_content=post&gclid=unique-secret','https://unknown.example/private?q=secret');
  assert.deepEqual(touch,{page:'/',channel:'paid',utm_content:'post',click_marker:'gclid'});
  assert.equal(restoreAcquisition('{broken'),undefined);
  assert.equal(restoreAcquisition('{"first":{"page":"/api/staff","channel":"paid"}}'),undefined);
  assert.deepEqual(restoreAcquisition(JSON.stringify({first:{...touch,utm_campaign:'unsafe',referrer:'unknown.example'}}))?.first,touch);
});
