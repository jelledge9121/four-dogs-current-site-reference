import { approvedCampaignLabels } from './campaign-labels';
import { browserAnalyticsRoute } from './browser-analytics';

const channelNames = ['paid', 'campaign', 'organic search', 'referral', 'direct or unknown'] as const;
type Channel = typeof channelNames[number];
export const touchFields = ['page','channel','referrer','utm_source','utm_medium','utm_campaign','utm_content','click_marker'] as const;
type Touch = Partial<Record<typeof touchFields[number], string>> & { page: string; channel: Channel };
export type Acquisition = { first: Touch; latest?: Touch };
const publicSources = ['google.com','bing.com','duckduckgo.com','search.yahoo.com','facebook.com','instagram.com','linkedin.com','tiktok.com','zola.com'];
const searchHosts = new Set(['google.com','bing.com','duckduckgo.com','search.yahoo.com']);
const validPage = (path: string) => path.length <= 220 && browserAnalyticsRoute(path) && !path.startsWith('/join-our-team');
const ownHost = (s:string) => s.toLowerCase().replace(/^www\./,'');

export function observeTouch(url: URL, canonical: URL, referrer: string): Touch | undefined {
  if (!validPage(canonical.pathname) || ownHost(canonical.hostname) !== '4dogsentertainment.com' ||
      canonical.pathname !== url.pathname) return;
  let host = '';
  try {
    const ref = new URL(referrer);
    if (['http:', 'https:'].includes(ref.protocol)) host = ownHost(ref.hostname);
  } catch { /* A missing referrer cannot identify a source. */ }
  if (host && [ownHost(url.hostname),ownHost(canonical.hostname)].includes(host)) return;
  const known = publicSources.find(source => host === source || host.endsWith('.'+source));
  const touch: Touch = {page:canonical.pathname,channel:'direct or unknown'};
  if (known) touch.referrer = known;
  const params = url.searchParams;
  for (const key of Object.keys(approvedCampaignLabels) as (keyof typeof approvedCampaignLabels)[]) {
    const values = params.getAll(key);
    if (values.length === 1 && approvedCampaignLabels[key].includes(values[0])) touch[key] = values[0];
  }
  for (const key of ['gclid','msclkid','fbclid']) {
    if (params.getAll(key).length === 1 && params.get(key)) { touch.click_marker = key; break; }
  }
  const medium = touch.utm_medium || '';
  if (['gclid','msclkid'].includes(touch.click_marker || '') || ['paid','ppc','cpc','paid_social'].includes(medium)) touch.channel = 'paid';
  else if (medium === 'organic' && ['google','bing'].includes(touch.utm_source || '')) touch.channel = 'organic search';
  else if (touch.utm_source || medium || touch.click_marker || touch.utm_campaign || touch.utm_content) touch.channel = 'campaign';
  else if (searchHosts.has(host)) touch.channel = 'organic search';
  else if (host) touch.channel = 'referral';
  return touch;
}

export function updateAcquisition(current: Acquisition | undefined, touch?: Touch): Acquisition | undefined {
  if (!touch) return current;
  const first = current?.first || touch;
  const latest = touch.channel === 'direct or unknown' ? current?.latest : touch;
  return { first, latest };
}

// A restored state may be old or malformed. Copy only approved values into form fields.
export function restoreAcquisition(raw: string | null): Acquisition | undefined {
  function read(t?: Touch): Touch | undefined {
    if (!t || typeof t.page !== 'string' || !validPage(t.page) || !channelNames.includes(t.channel)) return;
    const clean: Touch = { page:t.page, channel:t.channel };
    if (publicSources.includes(t.referrer || '')) clean.referrer = t.referrer;
    for (const key of Object.keys(approvedCampaignLabels) as (keyof typeof approvedCampaignLabels)[]) {
      if (approvedCampaignLabels[key].includes(t[key] || '')) clean[key] = t[key];
    }
    if (['gclid','msclkid','fbclid'].includes(t.click_marker || '')) clean.click_marker = t.click_marker;
    return clean;
  }
  try {
    const state = JSON.parse(raw || 'null');
    const first = read(state?.first);
    if (first) return {first, latest:read(state.latest)};
  } catch { /* Storage is optional. */ }
}
