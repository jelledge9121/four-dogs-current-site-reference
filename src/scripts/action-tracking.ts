import { bookingAccepted, isAnalyticsAction } from '../lib/analytics-actions';
import { productionAnalyticsHost } from '../lib/browser-analytics';

// Public analytics excludes form fields, URLs, and persistent browser identifiers.
const analyticsHost = /^(?:www\.)?4dogsentertainment\.com$|^deploy-preview-\d+--4dogsentertainment\.netlify\.app$/;
const analyticsEnabled = analyticsHost.test(location.hostname)
  && !/^\/(?:admin|staff|register)(?:\/|$)/.test(location.pathname)
  && navigator.doNotTrack !== '1'
  && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
const clientId = analyticsEnabled ? crypto.randomUUID?.() : undefined;
const record = (action:string, destination:string, inquiryType?: string) => {
  const detail = { event:'four_dogs_action', action, destination, ...(inquiryType ? { inquiry_type: inquiryType } : {}) };
  window.dispatchEvent(new CustomEvent('fourdogs:action',{detail}));
  if (clientId && isAnalyticsAction(action)) {
    void fetch('/api/analytics/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, inquiry_type: inquiryType, client_id: clientId }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {});
  }
};
document.addEventListener('click',event=>{
  const calendarControl=(event.target as Element)?.closest?.('[data-calendar-action]') as HTMLElement|null;
  if(calendarControl){
    if(calendarControl.tagName!=='SUMMARY' || !calendarControl.closest('details')?.open) record(calendarControl.dataset.calendarAction!,calendarControl.dataset.calendarId || 'calendar');
    return;
  }
  if ((event.target as Element)?.closest?.('[data-pack-open]')) { record('text_club_open', 'text-club'); return; }
  const anchor=(event.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;
  if(!anchor || anchor.getAttribute('href')?.startsWith('#'))return;
  const url=new URL(anchor.href,location.href);
  if(anchor.hasAttribute('data-pack-sms')) record('text_club_sms_click','text-club');
  else if(url.origin===location.origin && url.pathname==='/register/') record('rsvp_click','/register/');
  else if(['www.instagram.com','www.facebook.com','www.tiktok.com'].includes(url.hostname)) record('social_outbound_click',url.hostname);
  else if(anchor.dataset.eventAction)record(anchor.dataset.eventAction,url.origin===location.origin?url.pathname:url.hostname);
  else if(url.origin===location.origin && url.pathname.startsWith('/events/') && !['/events/','/events/feed.json'].includes(url.pathname) && !url.pathname.includes('/category/'))record('event_details',url.pathname);
  else if(url.origin===location.origin && url.pathname==='/booking/')record('booking_form_open',url.pathname);
  else if(anchor.closest('.event-detail-hero') && url.origin!==location.origin)record('attendance_action',url.hostname);
});
window.addEventListener('fourdogs:calendar-copy',event=>{
  const detail=(event as CustomEvent).detail;
  if(detail && /^calendar_(venue|all)_copy_success$/.test(detail.action) && typeof detail.scope==='string') record(detail.action,detail.scope);
});
document.querySelector<HTMLFormElement>('form[name="booking"]')?.addEventListener('submit',event=>{
  const form=event.currentTarget as HTMLFormElement;
  const service=new FormData(form).get('service');
  record(service==='Venue Entertainment'?'venue_partnership_inquiry_attempt':'booking_submission_attempt','/booking/');
});
const inquiryTypes = new Map([
  ['Wedding DJ / Entertainment', 'wedding'],
  ['Corporate Event', 'corporate'],
  ['Private Event', 'private'],
  ['Venue Entertainment', 'venue'],
]);
window.addEventListener('fourdogs:booking-accepted', event => {
  const service = (event as CustomEvent).detail?.service;
  record(bookingAccepted, '/booking/', inquiryTypes.get(service));
});
// Keep attribution on the native Netlify submission so accepted requests can be
// counted by service, even when no analytics collector is configured.
try {
  const referrer = document.referrer ? new URL(document.referrer) : null;
  const key = 'fourdogs-entry-v1';
  if (!sessionStorage.getItem(key) || (referrer && referrer.origin !== location.origin)) {
    const params = new URLSearchParams(location.search);
    const medium = params.get('utm_medium')?.toLowerCase();
    const paid = params.has('gclid') || params.has('msclkid') || ['paid','cpc','ppc','paid_social'].includes(medium || '');
    const search = /(^|\.)(google\.com|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(referrer?.hostname || '');
    const channel = paid ? 'paid' : medium && medium !== 'organic' ? 'campaign' : search || medium === 'organic' ? 'organic search' : referrer && referrer.origin !== location.origin ? 'referral' : 'direct or unknown';
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const page = canonical ? new URL(canonical.href).pathname : '';
    sessionStorage.setItem(key, JSON.stringify({ channel, page }));
  }
  const entry = JSON.parse(sessionStorage.getItem(key) || '{}');
  const form = document.querySelector<HTMLFormElement>('form[name="booking"]');
  if (form) {
    for (const [name, value] of [['entry-channel', entry.channel], ['entry-page', entry.page]]) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement && typeof value === 'string') field.value = value;
    }
    record('booking_page_view', location.pathname);
  }
} catch {
  // Browsers that disable session storage can still submit the native form.
}
export {};

if(document.querySelector('[data-holiday-page]')){
  let channel='unknown';
  try{const source=JSON.parse(sessionStorage.getItem('fourdogs-entry-v1')||'{}').channel;
    if(['paid','campaign','organic search','referral','direct or unknown'].includes(source))channel=source;
  }catch{}
  // Only enumerated action names leave the browser, with credentials and referrer omitted.
  window.addEventListener('fourdogs:action',(e)=>{
    const {action,destination}=(e as CustomEvent).detail;
    const names:Record<string,string>={christmas_card_pack:'card-pack',christmas_certificate:'certificate',christmas_spotify:'spotify',christmas_event:'event',christmas_calendar:'calendar',christmas_entry_received:'entry-received',christmas_recommendation_received:'recommendation-received',christmas_player:'player-open'};
    let metric=names[action];
    if(action==='christmas_landing')metric='landing-'+channel.replaceAll(' ','-');
    if(action==='christmas_card_pdf'||action==='christmas_card_image'){
      const card=/\/card-(0[1-9]|10)\.(pdf|png)$/.exec(destination);
      if(card)metric='card-'+card[1]+'-'+card[2];
    }
    if(metric && analyticsEnabled && productionAnalyticsHost(location.hostname))void fetch('/christmas-bingo/metrics/'+metric,{credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  });
  document.querySelector('[data-player]')?.addEventListener('toggle',e=>{
    if((e.target as HTMLDetailsElement).open)record('christmas_player','spotify');
  });
  record('christmas_landing',channel);
  window.addEventListener('fourdogs:christmas-received',(e)=>{
    const kind=(e as CustomEvent).detail;
    if(kind==='entry'||kind==='recommendation')record('christmas_'+kind+'_received','/christmas-bingo/');
  });
}


// A rendered detail view is distinct from clicking a link to one.
if (document.querySelector('.event-detail-hero')) record('event_detail_view', location.pathname);
document.querySelector<HTMLInputElement>('input[name="newsletter"]')?.addEventListener('change', event => {
  if ((event.target as HTMLInputElement).checked) record('newsletter_opt_in_selected', 'newsletter');
});

window.addEventListener('fde:campaign-action',event=>{
 const name=(event as CustomEvent).detail;
 if(analyticsEnabled && ['visit','view','select','start','complete'].includes(name))record('partner_campaign_'+name,'partner-campaign');
});
