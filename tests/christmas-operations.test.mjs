import test from 'node:test';
import assert from 'node:assert/strict';
import guard from '../netlify/edge-functions/christmas-form.mjs';
import { handler } from '../netlify/functions/submission-created.mjs';
import campaign from '../src/data/christmas/active.mjs';

const data = { 'form-name': `doggone-christmas-bingo-entry-${campaign.year}`, name: 'Synthetic QA', city: 'Test town', email: 'qa@example.invalid', eligible: 'yes', completed: 'yes' };
const edge = (fields = data) => guard(new Request('https://4dogsentertainment.com/christmas-bingo/forms/', { method: 'POST', body: new URLSearchParams(fields) }), { next: () => new Response(null, { status: 202 }) });
const event = (fields = {}, time = campaign.opens) => ({ body: JSON.stringify({ payload: { form_name: data['form-name'], created_at: time, data: { ...data, ...fields } } }) });

test('Campaign permits the entire approved final Eastern minute and rejects the first excluded instant', async () => {
  const original = Date.now;
  try {
    Date.now = () => Date.parse(campaign.opens) - 1;
    assert.equal((await edge()).status, 403);
    Date.now = () => Date.parse(campaign.opens);
    assert.equal((await edge()).status, 202);
    Date.now = () => Date.parse(campaign.closesExclusive) - 1;
    assert.equal((await edge()).status, 202);
    Date.now = () => Date.parse(campaign.closesExclusive);
    assert.equal((await edge()).status, 410);
    assert.equal(campaign.draw, '2026-12-26');
  } finally { Date.now = original; }
});

test('Entry requires eligibility and completion, accepts no newsletter consent, and rejects bots', async () => {
  const original = Date.now;
  try {
    Date.now = () => Date.parse(campaign.opens);
    assert.equal((await edge()).status, 202);
    assert.equal((await edge({ ...data, newsletter: 'yes' })).status, 202);
    assert.equal((await edge({ ...data, eligible: 'no' })).status, 422);
    assert.equal((await edge({ ...data, completed: 'no' })).status, 422);
    assert.equal((await edge({ ...data, 'bot-field': 'filled' })).status, 422);
  } finally { Date.now = original; }
});

test('Unchecked consent, preview, invalid eligibility and late receipts never call the newsletter provider', async () => {
  const fetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw Error('Unexpected provider call'); };
  try {
    for (const sample of [event(), event({ newsletter: 'yes', preview: 'yes' }), event({ newsletter: 'yes', eligible: 'no' }), event({ newsletter: 'yes', completed: 'no' }), event({ newsletter: 'yes', 'bot-field': 'filled' }), event({ newsletter: 'yes' }, campaign.closesExclusive)]) {
      assert.equal((await handler(sample)).statusCode, 204);
    }
    assert.equal(calls, 0);
  } finally { globalThis.fetch = fetch; }
});

test('Consenting replay uses the same email upsert without forced active status; failures surface safely', async () => {
  const original = { fetch: globalThis.fetch, info: console.info, token: process.env.MAILERLITE_API_TOKEN, group: process.env.MAILERLITE_NEWSLETTER_GROUP_ID };
  process.env.MAILERLITE_API_TOKEN = 'synthetic-provider-token';
  process.env.MAILERLITE_NEWSLETTER_GROUP_ID = 'synthetic-group';
  const requests = [], messages = [];
  console.info = (...args) => messages.push(args.join(' '));
  globalThis.fetch = async (url, init) => { requests.push({ url, body: JSON.parse(init.body) }); return Response.json({ data: { id: 'same-synthetic-id', status: 'unsubscribed' } }); };
  try {
    await handler(event({ newsletter: 'yes' }));
    await handler(event({ newsletter: 'yes' }));
    assert.deepEqual(requests[0], requests[1]);
    assert.equal(requests[0].url, 'https://connect.mailerlite.com/api/subscribers');
    assert.deepEqual(requests[0].body, { email: 'qa@example.invalid', groups: ['synthetic-group'] });
    assert.ok(messages.every(m => m.includes('sync_received') && !m.includes('qa@example') && !m.includes('synthetic-provider-token')));
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(handler(event({ newsletter: 'yes' })), /HTTP 503/);
    delete process.env.MAILERLITE_API_TOKEN;
    await assert.rejects(handler(event({ newsletter: 'yes' })), /configuration missing/);
  } finally {
    globalThis.fetch = original.fetch; console.info = original.info;
    for (const [key, value] of [['MAILERLITE_API_TOKEN', original.token], ['MAILERLITE_NEWSLETTER_GROUP_ID', original.group]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
