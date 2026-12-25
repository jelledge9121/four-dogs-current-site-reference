import { applyInquiryAttribution } from './inquiry-attribution';
import { bookingAccepted, isAnalyticsAction } from '../lib/analytics-actions';
import { productionAnalyticsHost } from '../lib/browser-analytics';

// Public analytics excludes form fields, URLs, and persistent browser identifiers.
const analyticsHost = /^(?:www\.)?4dogsentertainment\.com$|^deploy-preview-\d+--4dogsentertainment\.netlify\.app$/;
const optedOut = navigator.doNotTrack === '1'
  || !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  || (window as Window & { doNotTrack?: string }).doNotTrack === '1';
const analyticsEnabled = analyticsHost.test(location.hostname)
  && !/^\/(?:admin|staff|register)(?:\/|$)/.test(location.pathname)
  && !optedOut;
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
document.addEventListener('fourdogs:payment-popup', event => {
  const action = (event as CustomEvent).detail;
  if (['wedding_popup_view', 'wedding_popup_dismiss', 'wedding_popup_click'].includes(action)) {
    record(action, '/weddings/');
  }
});
document.querySelector<HTMLDetailsElement>('#payment-options details')?.addEventListener('toggle', event => {
  if ((event.target as HTMLDetailsElement).open) record('wedding_payment_faq', '/weddings/');
});
const friendsPage = location.pathname.replace(/\/$/, '') === '/things-to-do-columbia-sc';
if (friendsPage) record('friends_landing_view', '/things-to-do-columbia-sc/');
window.addEventListener('fourdogs:share', event => {
  const action = (event as CustomEvent).detail;
  if (['event_share_open','event_share_handoff','event_link_copied'].includes(action)) record(action, 'event');
});
document.addEventListener('click',event=>{
  const calendarControl=(event.target as Element)?.closest?.('[data-calendar-action]') as HTMLElement|null;
  if(calendarControl){
    if(calendarControl.tagName!=='SUMMARY' || !calendarControl.closest('details')?.open) record(calendarControl.dataset.calendarAction!,calendarControl.dataset.calendarId || 'calendar');
    return;
  }
  if ((event.target as Element)?.closest?.('[data-pack-open]')) { record('text_club_open', 'text-club'); return; }
  const anchor=(event.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;
  if (!anchor) return;
  if (anchor.getAttribute('href')?.startsWith('#')) {
    if (anchor.dataset.eventAction === 'registration_click') record('registration_click', 'registration');
    return;
  }
  const url=new URL(anchor.href,location.href);
  if (friendsPage && anchor.closest('.visitor-row') && url.origin === location.origin && /^\/events\/[^/]+\/$/.test(url.pathname)) {
    record('friends_event_click', 'event');
  }
  if (url.protocol === 'mailto:') { record('direct_email_click','email'); return; }
  if (url.origin === location.origin && url.pathname === '/booking/') {
    const category = inquiryTypes.get(url.searchParams.get('service') || '');
    record('booking_form_open', '/booking/', category);
    if (anchor.dataset.eventAction && anchor.dataset.eventAction !== 'booking_form_open') record(anchor.dataset.eventAction, '/booking/', category);
    return;
  }
  if (location.pathname === '/' && url.origin === location.origin) {
    const journeys:Record<string,string> = {'/events/':'game_night_calendar_open','/weddings/':'wedding_journey_open','/services/private-corporate-events/':'private_corporate_journey_open'};
    if (journeys[url.pathname]) { record(journeys[url.pathname],url.pathname); return; }
  }
  if(anchor.hasAttribute('data-pack-sms')) record('text_club_sms_click','text-club');
  else if(url.origin===location.origin && url.pathname==='/register/') record('rsvp_click','/register/');
  else if(['www.instagram.com','www.facebook.com','www.tiktok.com'].includes(url.hostname)) record('social_outbound_click',url.hostname);
  else if(anchor.dataset.eventAction)record(anchor.dataset.eventAction,url.origin===location.origin?url.pathname:url.hostname);
  else if(url.origin===location.origin && url.pathname.startsWith('/events/') && !['/events/','/events/feed.json'].includes(url.pathname) && !url.pathname.includes('/category/'))record('event_details',url.pathname);
  else if(anchor.closest('.event-detail-hero') && url.origin!==location.origin)record('attendance_action',url.hostname);
});
window.addEventListener('fourdogs:calendar-copy',event=>{
  const detail=(event as CustomEvent).detail;
  if(detail && /^calendar_(venue|all)_copy_success$/.test(detail.action) && typeof detail.scope==='string') record(detail.action,detail.scope);
});

const inquiryTypes = new Map([
  ['Wedding DJ / Entertainment', 'wedding'],
  ['Corporate Event', 'corporate'],
  ['Private Event', 'private'],
  ['Venue Entertainment', 'venue'],
]);
// One success per form submission, never on a click or receipt-page load.
window.addEventListener('fourdogs:registration-accepted', event => {
  const kind = (event as CustomEvent).detail;
  if (kind === 'optional') record('public_preregistration_accepted', 'registration');
  if (kind === 'required') record('public_registration_accepted', 'registration');
});
window.addEventListener('fourdogs:booking-accepted', event => {
  const service = (event as CustomEvent).detail?.service;
  record(bookingAccepted, '/booking/', inquiryTypes.get(service));
  if (inquiryTypes.get(service) === 'wedding' && new URLSearchParams(location.search).get('via') === 'wedding-options') {
    record('wedding_payment_inquiry', '/booking/');
  }
});
applyInquiryAttribution(optedOut);
const bookingForm = document.querySelector<HTMLFormElement>('form[name="booking"]');
if (bookingForm) {
  const category = () => inquiryTypes.get(bookingForm.querySelector<HTMLSelectElement>('#service')?.value || new URLSearchParams(location.search).get('service') || '');
  record('booking_page_view','/booking/',category());
  bookingForm.addEventListener('input', () => record('booking_form_start','/booking/',category()), {once:true});
  bookingForm.querySelector<HTMLDetailsElement>('#optional-details')?.addEventListener('toggle',event => {
    if ((event.target as HTMLDetailsElement).open) record('booking_details_open','/booking/',category());
  });
  let validating = false;
  bookingForm.addEventListener('invalid', () => {
    if (validating) return;
    validating = true;
    record('booking_validation_error','/booking/',category());
    setTimeout(() => { validating = false; }, 0);
  }, true);
  bookingForm.addEventListener('submit', () => {
    record(category() === 'venue' ? 'venue_partnership_inquiry_attempt' : 'booking_submission_attempt','/booking/',category());
  });
}
if (location.pathname === '/events/') record('calendar_view','/events/');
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
