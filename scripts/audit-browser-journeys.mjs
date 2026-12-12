// Run against a local preview only. POSTs are fulfilled by fixtures and never reach a server.
// PLAYWRIGHT_MODULE may point to an installed Playwright module outside this repo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=process.env.AUDIT_BASE_URL || 'http://localhost:3000';
assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Fixtures must run locally');
const dir='docs/audit-repair-2026-12-07/evidence';fs.mkdirSync(dir,{recursive:true});
const results=[];const check=(name,condition,detail)=>{results.push({name,passed:!!condition,detail});};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const width of [320,390,768,1440]){
 const context=await browser.newContext({viewport:{width,height:width===768?1024:844}});
 await context.route('**/*',route=>{const request=route.request();if(request.method()==='POST')return route.abort();if(new URL(request.url()).origin!==new URL(base).origin)return route.abort();return route.continue();});
 const page=await context.newPage();
 for(const [journey,path] of [['tonight','/events/?range=tonight'],['returning','/rewards/'],['owner','/for-venues/'],['wedding','/weddings/'],['corporate','/services/private-corporate-events/']]){
  const response=await page.goto(base+path,{waitUntil:'networkidle'});check(`${width} ${journey} HTTP`,response.status()===200,response.status());
  check(`${width} ${journey} reflow`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`${dir}/journey-${journey}-${width}.png`,fullPage:true,style:'astro-dev-toolbar{display:none!important}'});
  if(journey==='owner'||journey==='wedding'||journey==='corporate'){
   const expected=journey==='owner'?'Venue Entertainment':journey==='wedding'?'Wedding DJ / Entertainment':'Corporate Event';
   const href=await page.locator(`a[href*="/booking/?service="]`).evaluateAll((links,expected)=>links.map(a=>a.getAttribute('href')).find(href=>new URL(href,location.origin).searchParams.get('service')===expected),expected);
   check(`${width} ${journey} inquiry link`,!!href,{expected,href});
   if(href){await page.goto(base+href,{waitUntil:'networkidle'});check(`${width} ${journey} prefill`,await page.locator('#service').inputValue()===expected);}
  }
 }
 await page.goto(base+'/events/',{waitUntil:'networkidle'});
 const first=page.locator('[data-event-id]').first();check(`${width} next event present`,await first.count()>0);
 if(width===390){const detail=await first.evaluate(el=>({rect:el.getBoundingClientRect().toJSON(),title:el.querySelector('h3')?.getBoundingClientRect().toJSON(),venue:el.querySelector('.event-place')?.getBoundingClientRect().toJSON(),time:el.querySelector('.event-time')?.getBoundingClientRect().toJSON(),text:el.innerText}));check('390 next event title visible',detail.title?.bottom<=844,detail);check('390 next event venue visible',detail.venue?.bottom<=844,detail.venue);check('390 next event time visible',detail.time?.bottom<=844,detail.time);}
 const firstLink=await first.locator('h3 a').getAttribute('href');
 await page.goto(base+firstLink,{waitUntil:'networkidle'});check(`${width} guest calendar options`,await page.locator('#add-to-calendar').count()===1);
 const ics=await page.locator('[data-calendar-action="calendar_event_save_ics"]').getAttribute('href');const feed=await context.request.get(base+ics);check(`${width} guest ICS`,feed.status()===200 && (await feed.text()).includes('UID:'));
 check(`${width} venue subscription`,await page.locator('.calendar-follow-link').count()===1);
 await page.locator('[data-pack-open]').first().click();check(`${width} SMS explicit handoff`,(await page.locator('[data-pack-sms]').first().getAttribute('href')).startsWith('sms:'));check(`${width} SMS consent disclosure`,await page.getByText('Recurring promotional texts. Message and data rates may apply. Reply STOP to unsubscribe.').isVisible());await page.keyboard.press('Escape');check(`${width} SMS dismiss`,await page.locator('[data-pack-popup]').isHidden());
 await context.close();
}
// Local success and failure fixtures, including retry and preserved entered values.
for(const status of [503,200]){
 const ctx=await browser.newContext();let posts=0;await ctx.route('**/*',route=>{const req=route.request();if(req.method()==='POST'){posts++;return route.fulfill({status,contentType:'text/html',body:'Local fixture response'});}if(new URL(req.url()).origin!==new URL(base).origin)return route.abort();return route.continue();});
 const page=await ctx.newPage();await page.goto(base+'/booking/?service=Corporate%20Event',{waitUntil:'networkidle'});await page.locator('[name="name"]').fill('Fictional Test Guest');await page.locator('[name="email"]').fill('fictional@example.invalid');await page.locator('button[type=submit]').click();
 if(status===503){await page.getByText('We couldn’t confirm receipt.',{exact:false}).waitFor();check('booking failure retains details',await page.locator('[name="name"]').inputValue()==='Fictional Test Guest');check('booking failure retry enabled',await page.locator('button[type=submit]').isEnabled());}
 else{await page.waitForURL('**/thank-you/');check('booking confirmed fixture navigation',page.url().endsWith('/thank-you/'));check('booking success truthful next step',(await page.locator('body').innerText()).includes('An inquiry is not a confirmed booking.'));}
 check(`booking ${status} intercepted exactly once`,posts===1,posts);await ctx.close();
}
for(const mode of ['reduce','saveData','normal']){
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:mode==='reduce'?'reduce':'no-preference'});let media=0;
 if(mode==='saveData')await ctx.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true,addEventListener(){}}}));
 await ctx.route('**/*',route=>{const req=route.request();if(/community\.(mp4|webm)/.test(req.url()))media++;if(req.method()==='POST'||new URL(req.url()).origin!==new URL(base).origin)return route.abort();return route.continue();});
 const page=await ctx.newPage();await page.goto(base+'/',{waitUntil:'networkidle'});await page.waitForTimeout(1000);
 const state=await page.locator('video').evaluate(video=>({muted:video.muted,paused:video.paused,sources:video.children.length}));
 check(`${mode} film muted`,state.muted,state);
 if(mode!=='normal'){check(`${mode} no media request`,media===0,media);check(`${mode} film paused`,state.paused);}
 else{check('mobile film waits for play',state.paused && media===0,state);await page.locator('.film-control').click();await page.waitForFunction(()=>!document.querySelector('#community-film').paused && document.querySelector('.film').hasAttribute('data-frame'));check('mobile film plays on request',media>0,media);await page.locator('.film-control').click();check('film pause control',await page.locator('video').evaluate(video=>video.paused));}
 check(`${mode} poster available`,await page.locator('.film img').evaluate(img=>img.complete&&img.naturalWidth>0));await ctx.close();
}
await browser.close();fs.writeFileSync(`${dir}/journey-results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({passed:results.filter(r=>r.passed).length,total:results.length,failed:results.filter(r=>!r.passed)},null,2));if(results.some(r=>!r.passed))process.exitCode=1;
