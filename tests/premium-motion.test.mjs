import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = file('src/pages/index.astro');
const hero = file('src/components/HomeHero.astro');
const featuredVideo = file('src/components/FeaturedHeroVideo.astro');
const layout = file('src/layouts/Base.astro');
const css = file('src/styles/premium-motion.css');
const eventCard = file('src/components/EventCard.astro');
const footer = file('src/components/Footer.astro');

test('booking and public-event actions remain distinct', () => {
  assert.match(home, /class="button fd-booking-button" href="\/booking\/"/);
  assert.match(home, /class="button secondary" href="\/events\/"/);
  assert.match(home, /<HomeHero\s*\/>/);
  assert.match(home, /<HomeHero\s*\/>\s*<section class="dates" id="next-games">/);
  assert.match(home, /class="proof"[\s\S]*<FeaturedHeroVideo\s*\/>/);
  assert.match(hero, /href="\/booking\/">Plan an Event/);
  assert.match(hero, /fetchpriority="high"/);
  assert.match(featuredVideo, /loading="lazy"/);
  assert.match(hero, /href="\/events\/">Find a Game Night/);
  assert.match(home, /Let’s Talk About Your Venue/);
  assert.match(hero, /Explore Weddings/);
  assert.match(hero, /private-corporate-events/);
  assert.match(eventCard, /Event details:/);
});

test('progressive effects keep content visible without browser support', () => {
  assert.match(layout, /premium-motion\.css/);
  assert.doesNotMatch(layout, /premium-motion\.ts/);
  assert.match(eventCard, /data-fd-reveal/);
});

test('reduced-motion and touch preferences are respected', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /hover:\s*hover/);
});

test('regional service area and structured-data hooks remain intact', () => {
  assert.match(home, /South Carolina, North Carolina, and Georgia/);
  assert.match(footer, /Serving South Carolina, North Carolina & Georgia/);
  assert.match(eventCard, /data-event-id=\{event\.id\}/);
  assert.match(eventCard, /startIso\(event\)/);
  assert.match(layout, /application\/ld\+json/);
});

test('featured recap is poster-first, responsive, and opt-in', () => {
  assert.match(featuredVideo, /srcset=\{/);
  assert.match(featuredVideo, /width: 512/);
  assert.match(featuredVideo, /height: 910/);
  const videoTag = featuredVideo.match(/<video[^>]*>/)?.[0];
  assert.ok(videoTag);
  assert.match(videoTag, /hidden controls playsinline preload="none"/);
  assert.doesNotMatch(videoTag, /\b(?:src|autoplay)=/);
  assert.match(featuredVideo, /video\.src = launch\.href/);
  assert.match(featuredVideo, /video\.play\(\)/);
  assert.match(featuredVideo, /aspect-ratio: 512 \/ 910/);
  assert.match(featuredVideo, /object-fit: contain/);
  assert.match(featuredVideo, /focus-visible/);
});
