// Run against a local fixture/dev server only: AUDIT_BASE_URL=http://localhost:3000 node scripts/audit/verify-ui.cjs
// Requires Playwright and a Chromium executable; never submits a live form.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const base = process.env.AUDIT_BASE_URL || 'http://localhost:3000';
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/);
const output = 'docs/audit-repairs/evidence';
mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const p = await browser.newPage({ reducedMotion: 'reduce' });
  const results = [];
  const goto = async path => { await p.goto(base + path); await p.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' }); };
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900]]) {
    await p.setViewportSize({ width,height });
    await goto('/');
    assert.equal(await p.locator('#community-film').getAttribute('muted'), '');
    assert.equal(await p.locator('#community-film source').count(), 0, 'reduced motion must not request video');
    const actions = await p.locator('.cinema .actions').boundingBox();
    if (width === 320) assert.ok(actions.y + actions.height <= height, 'both home actions visible at 320');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.screenshot({ path: `${output}/home-after-${width}.png` });
    await goto('/events/');
    const first = p.locator('.event-row').first();
    for (const selector of ['h3','.event-time','.event-place']) {
      const box = await first.locator(selector).boundingBox();
      if (width === 390) assert.ok(box.y + box.height <= height, `first result ${selector} visible without scrolling`);
    }
    await p.screenshot({ path: `${output}/calendar-after-${width}.png` });
    const filters = p.locator('.discovery-form details');
    if (!(await filters.getAttribute('open'))) await filters.locator('summary').click();
    for (const field of ['city','category','venue','price','from','to']) assert.ok(await p.locator(`[name="${field}"]`).isVisible());
    await goto('/weddings/');
    const link = p.locator('.wedding-gallery-feature a');
    await link.scrollIntoViewIfNeeded();
    await link.locator('img').evaluate(img => img.decode());
    let reached = false;
    for (let tab = 0; tab < 80; tab++) {
      await p.keyboard.press('Tab');
      reached = await link.evaluate(el => document.activeElement === el);
      if (reached) break;
    }
    assert.ok(reached, 'ceremony link reachable through keyboard Tab sequence');
    const style = await link.evaluate(el => { const s = getComputedStyle(el,'::after'); return {content:s.content,inset:s.inset,border:s.borderTopWidth,shadow:s.boxShadow}; });
    assert.equal(style.border,'3px'); assert.notEqual(style.content,'none'); assert.notEqual(style.shadow,'none');
    await link.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 150, behavior:'instant' }));
    await p.screenshot({ path: `${output}/wedding-focus-after-${width}.png` });
    results.push({ width, height, homeActions:actions, focus:style, status:'passed' });
  }
  await p.setViewportSize({width:320,height:640});
  await goto('/');
  await p.addStyleTag({content:'html{font-size:20px}'});
  for (const button of await p.locator('.cinema .actions a').all()) {
    await button.scrollIntoViewIfNeeded();
    assert.ok(await button.isVisible());
  }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'large text must reflow');
  await p.screenshot({path:`${output}/home-large-text-320.png`});
  results.push({test:'320px at 125% base text size',status:'passed'});
  await p.setViewportSize({width:768,height:1024});
  let release; const hold = new Promise(r => release = r);
  await p.route('**/four-dogs-private-event-dance-floor-02-poster.webp', async route => { await hold; await route.continue(); });
  await p.addInitScript(() => { window.auditCLS=0; new PerformanceObserver(list => { for(const entry of list.getEntries()) if(!entry.hadRecentInput) window.auditCLS += entry.value; }).observe({type:'layout-shift',buffered:true}); });
  await p.goto(base+'/services/private-corporate-events/', {waitUntil:'domcontentloaded'});
  const image = p.locator('img[src*="dance-floor-02"]'); await image.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  const heading = p.getByRole('heading',{name:'Built around the group in the room.'});
  const before = await heading.evaluate(el => el.getBoundingClientRect().top + scrollY);
  const imageBox = await image.boundingBox(); assert.equal(imageBox.height,414);
  release(); await image.evaluate(img => img.decode()); await p.waitForTimeout(200);
  const after = await heading.evaluate(el => el.getBoundingClientRect().top + scrollY);
  assert.equal(after-before,0); const cls=await p.evaluate(()=>window.auditCLS); assert.ok(cls<=.1);
  results.push({test:'delayed corporate image',viewport:'768x1024',reserved:imageBox,headingShift:after-before,cls,status:'passed'});
  writeFileSync(`${output}/ui-verification.json`, JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify(results,null,2)); await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
