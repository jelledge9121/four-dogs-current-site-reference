import { defineConfig } from 'astro/config';
import { execFileSync } from 'node:child_process';
import sitemap from '@astrojs/sitemap';
import netlify from '@astrojs/netlify';
import venueData from './src/data/venues.json' with { type: 'json' };
import guides from './src/data/guides.json' with { type: 'json' };
import { services } from './src/data/services.ts';
import { localSeoPages } from './src/data/localSeoPages.ts';
const venues=venueData.venues;
const origin = 'https://4dogsentertainment.com';
const cities = ['lexington-sc','columbia-sc','west-columbia-cayce-sc','irmo-chapin-sc','fountain-inn-sc'];
// Revision is stable per source commit, including venue-only and recurrence edits.
let calendarBuildRevision = 0;
try { calendarBuildRevision = Number(execFileSync('git', ['log','-1','--format=%ct','HEAD'], {encoding:'utf8'}).trim()) || 0; } catch { /* Existing event timestamps remain authoritative fallback. */ }
export default defineConfig({
  vite: {
    // A preview build must never set production robots directives.

    define: {
      'import.meta.env.FDE_DRAFT': JSON.stringify(process.env.CONTEXT !== 'production'),
      __FDE_CALENDAR_BUILD_REVISION__: JSON.stringify(calendarBuildRevision),
      __FDE_BROWSER_ANALYTICS_ENABLED__: JSON.stringify(
        process.env.CONTEXT === 'production' && process.env.FDE_BROWSER_ANALYTICS_ENABLED === 'true',
      ),
    },
  },
  site: origin,
  output: 'static',
  adapter: netlify(),
  integrations: [sitemap({
    customPages: [...guides.map(g=>`${origin}/guides/${g.slug}/`), origin+'/', origin+'/things-to-do-columbia-sc/', origin+'/events/',origin+'/meet-the-pack/',origin+'/christmas-bingo/', origin+'/for-venues/',  ...venues.map(v=>`${origin}/venues/${v.slug}/`), ...cities.map(c=>`${origin}/areas/${c}/`), ...services.map(s=>`${origin}/services/${s.slug}/`), ...localSeoPages.map(p=>`${origin}/${p.slug}/`)],
    customSitemaps: [origin+'/event-sitemap.xml'],
    filter: url => !/\/january-bingo\/(forms|enter|entry-received)\/?$/.test(url) && !url.endsWith("/services/weddings/") && !/\/christmas-bingo\/(forms|entry-received|recommendation-received)\//.test(url) && !url.includes('/admin/') && !url.includes('/staff/') && !url.includes('/api/') && !/\/register(?:\/|$)/.test(new URL(url).pathname) && !url.endsWith('/thank-you/') && !url.endsWith('/not-found/'),
  })],
});
