import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entry, entryState, opensAt, closesAt } from '../src/data/january-giveaway.mjs';
import guard from '../netlify/edge-functions/january-bingo.mjs';

const host = 'https://4dogsentertainment.com';
const valid = {
  'form-name': entry.form, 'bot-field': '', name: 'Example Player', email: 'example@example.org',
  'facebook-name': 'Example Player', city: 'Example', card: '07',
  completed: 'yes', eligible: 'yes', consent: 'yes'
};
const submit = (values = {}, path = '/january-bingo/forms/', origin = host) => {
  const req = new Request(origin + path, { method: 'POST', body: new URLSearchParams({...valid, ...values}) });
  return guard(req, { deploy:{context:'production'}, next:async () => {
    assert.equal(req.bodyUsed, false);
    assert.equal((await req.formData()).get('card'), '07');
    return new Response('Passed to Forms');
  }});
};

test('The full January 2027 Eastern window includes the last second of January', async t => {
  assert.equal(new Date(opensAt).toISOString(), '2027-01-01T05:00:00.000Z');
  assert.equal(new Date(closesAt).toISOString(), '2027-02-01T05:00:00.000Z');
  assert.equal(entry.draw, '2027-02-02');
  assert.equal(entryState(NaN), 'closed');
  const clock = t.mock.method(Date,'now', () => opensAt-1);
  for (const [when,state,code] of [
    [opensAt-1, 'upcoming',403], [opensAt,'open',200],
    [closesAt-1,'open',200], [closesAt,'closed',410],
  ]) {
    clock.mock.mockImplementation(() => when);
    assert.equal(entryState(), state);
    for (const path of ['/january-bingo/forms/', '/january-bingo/entry-received/']) {
      assert.equal((await submit({},path)).status, code);
    }
  }
});

test('Form requires a complete household entry, excludes previews and never needs file uploads', async t => {
  t.mock.method(Date,'now',()=>opensAt);
  for (const key of Object.keys(valid).filter(k=>k!=='bot-field')) {
    assert.ok((await submit({[key]:''})).status >= 400, key);
  }
  for (const card of ['1','00','11','011']) assert.equal((await submit({card})).status,422);
  assert.equal((await submit({email:'not-an-email'})).status,422);
  assert.equal((await submit({'bot-field':'bot'})).status,400);
  assert.equal((await submit({'form-name':'doggone-christmas-bingo-entry-2026'})).status,400);
  assert.equal((await submit({},'/january-bingo/forms/','https://preview.example.org')).status,403);
  assert.equal((await submit({},'/january-bingo/enter/')).status,404);
  assert.equal(await (await submit()).text(),'Passed to Forms');
});
