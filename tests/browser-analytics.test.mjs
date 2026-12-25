import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { approvedCampaignLabels } from '../src/lib/campaign-labels.ts';
import { test } from 'node:test';

const component = readFileSync(new URL('../src/components/GoogleTagManager.astro', import.meta.url), 'utf8');
const bootstrap = component.match(/<script is:inline[^>]*>([\s\S]*?)<\/script>/)[1];
function load(href, { referrer = '', navigator = {}, duplicate = false, windowOptOut = false } = {}) {
  const scripts = [];
  const window = { ...(windowOptOut ? { doNotTrack: '1' } : {}) };
  const document = {
    referrer,
    querySelector: () => duplicate ? {} : null,
    createElement: () => ({ dataset: {} }),
    head: { append: tag => scripts.push(tag) },
  };
  runInNewContext(bootstrap, { allowed: approvedCampaignLabels, location: new URL(href), URL, navigator, window, document });
  return { scripts, commands: window.dataLayer?.map(args => Array.from(args)) ?? [] };
}
const root = 'https://4dogsentertainment.com/events/';
test('approved campaigns initialize one production container with safe parameters', () => {
  for (const [query, source, medium, name] of [
    ['', undefined, undefined, undefined],
    ['?utm_source=facebook&utm_medium=paid_social&utm_campaign=christmas-lights-bingo', 'facebook', 'paid_social', 'christmas-lights-bingo'],
    ['?utm_source=instagram&utm_medium=social', 'instagram', 'social', undefined],
    ['?utm_source=top-dawg&utm_medium=referral&utm_campaign=bring-your-friends&utm_content=event', 'top-dawg', 'referral', 'bring-your-friends'],
    ['?utm_source=mailerlite&utm_medium=email&utm_campaign=newsletter', 'mailerlite', 'email', 'newsletter'],
    ['?utm_source=charter-803&utm_medium=qr&utm_campaign=charter-803', 'charter-803', 'qr', 'charter-803'],
  ]) {
    const { scripts, commands } = load(root + query, { referrer: 'https://www.google.com/search?q=private-test' });
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtm.js?id=GTM-5JT6RV77');
    assert.equal(scripts[0].referrerPolicy, 'no-referrer');
    assert.equal(commands[0][0], 'consent');
    assert.equal(commands[0][2].ad_storage, 'denied');
    assert.equal(commands[0][2].ad_user_data, 'denied');
    assert.equal(commands[0][2].ad_personalization, 'denied');
    const params = commands[1][1];
    assert.equal(params.page_location, root);
    assert.equal(params.page_referrer, 'https://www.google.com/');
    assert.equal(params.campaign_source, source);
    assert.equal(params.campaign_medium, medium);
    assert.equal(params.campaign_name, name);
    assert.equal(params.ads_data_redaction, true);
    assert.equal(params.url_passthrough, false);
    assert.doesNotMatch(JSON.stringify(commands), /private-test/);
  }
});
test('unknown, duplicate, encoded and identifier-bearing queries fail closed', () => {
  for (const query of [
    '?utm_source=facebook&utm_medium=paid_social&email=test',
    '?utm_source=facebook&utm_medium=email&utm_campaign=private-person-name',
    '?utm_source=facebook&utm_medium=email&utm_campaign=%61',
    '?utm_source=facebook&utm_source=instagram&utm_medium=social',
    '?utm_source=facebook&utm_medium=paid_social&fbclid=abc123',
    '?gclid=abc123', '?utm_source=facebook', '?__proto__=foo',
    '?utm_source=facebook&utm_medium=email#secret',
  ]) {
    const { scripts, commands } = load(root + query);
    assert.equal(scripts.length, 0, query);
    assert.equal(commands.length, 0, query);
  }
});
test('privacy opt-outs, previews, insecure hosts and existing tags skip the loader', () => {
  for (const [href, options] of [
    [root, { navigator: { globalPrivacyControl: true } }],
    [root, { navigator: { doNotTrack: '1' } }],
    [root, { windowOptOut: true }],
    [root, { duplicate: true }],
    ['https://deploy-preview-57--4dogsentertainment.netlify.app/events/', {}],
    ['http://4dogsentertainment.com/events/', {}],
    ['https://4dogsentertainment.com.example.invalid/events/', {}],
  ]) {
    const { scripts, commands } = load(href, options);
    assert.equal(scripts.length, 0, href);
    assert.equal(commands.length, 0, href);
  }
});

test('native Text Club requires no vendor loader or broader public CSP', () => {
  const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
  const popup = readFileSync(new URL('../src/components/PackPopup.astro', import.meta.url), 'utf8');
  const staticPolicy = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
  const dynamicPolicy = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(base, /static\.slicktext\.com|sTagConfig|sTag\(/);
  for (const policy of [staticPolicy, dynamicPolicy]) assert.doesNotMatch(policy, /slicktext\.com/);
  assert.match(popup, /sms:\+18336315496\?body=PACK/);
  assert.match(popup, /sms:\+18336315496&body=PACK/);
  assert.match(popup, /Reply STOP to unsubscribe/);
  assert.match(popup, /Recurring promotional texts\. Message and data rates may apply/);
  assert.match(base, /!christmasArea && !registrationArea && <PackPopup/);
});

import { isAnalyticsAction } from '../src/lib/analytics-actions.ts';
test('registration success is separate from clicks, attendance and guest information', () => {
  for (const action of ['public_registration_accepted', 'public_preregistration_accepted', 'registration_click']) {
    assert.equal(isAnalyticsAction(action), true);
  }
  for (const action of ['attendance_confirmed', 'public_registration_accepted_guest@example.com', 'confirmed_booking']) {
    assert.equal(isAnalyticsAction(action), false);
  }
});
