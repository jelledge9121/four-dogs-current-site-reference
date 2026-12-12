import { observeTouch, restoreAcquisition, touchFields, updateAcquisition } from '../lib/inquiry-attribution';

const key = 'fourdogs-acquisition-v2';
const legacy = 'fourdogs-entry-v1';
const preference = 'fourdogs-acquisition-until';
const lifetime = 30 * 24 * 60 * 60 * 1000;
type Store = 'sessionStorage' | 'localStorage';
function access(store: Store, name: string, value?: string | null) {
  try {
    const storage = window[store];
    if (value === undefined) return storage.getItem(name);
    if (value === null) storage.removeItem(name);
    else storage.setItem(name, value);
  } catch { /* Storage restrictions must never block an inquiry. */ }
  return null;
}
export function applyInquiryAttribution(optOut: boolean) {
  const control = document.querySelector<HTMLInputElement>('[data-acquisition-consent]');
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const rememberUntil = Number(access('localStorage', preference));
  let remember = rememberUntil > Date.now() && rememberUntil <= Date.now() + lifetime;
  if (optOut || !remember) {
    access('localStorage', key, null);
    access('localStorage', preference, null);
  }
  if (optOut) {
    access('sessionStorage', key, null);
    access('sessionStorage', legacy, null);
    return;
  }
  if (!canonical || document.querySelector('meta[name="robots"][content*="noindex" i]')) return;
  const current = restoreAcquisition(access('sessionStorage', key)) || (remember ? restoreAcquisition(access('localStorage', key)) : undefined);
  const touch = observeTouch(new URL(location.href), new URL(canonical.href), document.referrer);
  const state = updateAcquisition(current, touch);
  if (state) {
    const data = JSON.stringify(state);
    access('sessionStorage', key, data);
    if (remember) access('localStorage', key, data);
    const entry = state.latest || state.first;
    access('sessionStorage', legacy, JSON.stringify({channel:entry.channel,page:entry.page}));
    const form = document.querySelector<HTMLFormElement>('form[name="booking"]');
    function set(name: string, value?: string) {
      const field = form?.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.value = value || '';
    }
    set('entry-channel', entry.channel);
    set('entry-page', entry.page);
    for (const kind of ['first','latest'] as const) {
      for (const field of touchFields) set(kind+'-'+field, state[kind]?.[field]);
    }
  }
  if (control) {
    control.parentElement!.hidden = false;
    control.checked = remember;
    control.addEventListener('change', () => {
      remember = control.checked;
      access('localStorage', preference, remember ? String(Date.now() + lifetime) : null);
      access('localStorage', key, remember && state ? JSON.stringify(state) : null);
      control.checked = Number(access('localStorage', preference)) > Date.now();
    });
  }
}
