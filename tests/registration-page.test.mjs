import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

// Render the real page without enabling registration, connecting a database,
// publishing a fixture route, or mutating the dev server's source files.
test('registration template preserves unavailable, active and existing RSVP states', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fde-registration-render-'));
  const sourceRoot = new URL('../src/', import.meta.url);
  const runtime = import.meta.resolve('astro/compiler-runtime');
  const url = file => pathToFileURL(join(dir,file)).href;
  const real = file => new URL(file, sourceRoot).href;
  async function compile(source, name) {
    const result = await transform(source, { filename: name, internalURL: runtime, resolvePath: value => value });
    return result.code
      .replaceAll('"astro/runtime/server/index.js"', JSON.stringify(runtime))
      .replace(/^import "[^"\n]+\?astro&type=style[^"\n]+";\n/gm, '');
  }
  try {
    const seed = JSON.parse(await readFile(new URL('../src/data/events/charter-803-2026-12-10.json',import.meta.url),'utf8'));
    const fixture = {...seed,id:'fictional-rsvp-fixture',slug:'fictional-rsvp-fixture',title:'Fictional RSVP fixture',date:'2099-12-10',status:'scheduled',admission:{kind:'free',verified:true},publicationStatus:'published',visibility:'public'};
    await writeFile(join(dir,'base.mjs'), await compile('---\nconst {title,noindex}=Astro.props;\n---\n<html><head><title>{title}</title>{noindex && <meta name="robots" content="noindex,follow"/>}</head><body><slot/></body></html>','FixtureBase.astro'));
    await writeFile(join(dir,'fixtures.mjs'), `
export const events=${JSON.stringify([fixture])};
export let state={policies:null,previous:null};
export function setState(next){state=next;}
export async function loadRegistrationPolicies(){return state.policies;}
export async function existingBrowserRegistration(){return state.previous;}
export {canRegisterFor} from ${JSON.stringify(real('lib/registration-availability.ts'))};
`);
    let compiled = await compile(await readFile(new URL('../src/pages/register.astro',import.meta.url),'utf8'),'register.astro');
    for (const [specifier, destination] of Object.entries({
      '../layouts/Base.astro':url('base.mjs'),
      '../data/events':url('fixtures.mjs'),
      '../lib/event-system':real('lib/event-system.ts'),
      '../data/venues':real('data/venues.ts'),
      '../lib/registration-core':real('lib/registration-core.ts'),
      '../lib/registration-availability':url('fixtures.mjs'),
      '../lib/registration-db':url('fixtures.mjs'),
    })) compiled = compiled.replaceAll(`'${specifier}'`,JSON.stringify(destination)).replaceAll(JSON.stringify(specifier),JSON.stringify(destination));
    await writeFile(join(dir,'register.mjs'),compiled);
    const [{default:Page},{setState}] = await Promise.all([import(url('register.mjs')),import(url('fixtures.mjs'))]);
    const container = await AstroContainer.create();
    const render = async state => {
      setState(state);
      return container.renderToString(Page, {request:new Request('https://fixture.invalid/register/?event='+fixture.id, {headers:{cookie:'fde_group=00000000-0000-4000-8000-000000000001'}})});
    };
    const unavailable=await render({policies:null,previous:null});
    assert.equal((unavailable.match(/Online registration is not available/g)||[]).length,1);
    assert.doesNotMatch(unavailable,/id="free-registration"|registration-help|Save your private link/);
    assert.match(unavailable,/href="\/events\/"[^>]*>Browse upcoming events/);
    const active=await render({policies:{[fixture.id]:{enabled:true}},previous:null});
    assert.match(active,/id="free-registration"/);
    assert.match(active,/Fictional RSVP fixture/);
    assert.match(active,/After your RSVP is confirmed, save the private link you receive/);
    assert.match(active,/does not reserve a restaurant table or guarantee seating/);
    const existing=await render({policies:{[fixture.id]:{enabled:true}},previous:'FICTIONAL-CODE'});
    assert.match(existing,/Your group already has an RSVP/);
    assert.match(existing,/\/register\/confirmation\/\?code=FICTIONAL-CODE/);
    assert.match(existing,/Use your existing private link/);
    assert.doesNotMatch(existing,/id="free-registration"/);
    const noOpen=await render({policies:{[fixture.id]:{enabled:false}},previous:null});
    assert.match(noOpen,/No open registrations at the moment/);
    assert.doesNotMatch(noOpen,/id="free-registration"|registration-help/);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
});
