import { keyed, slugPattern } from './model';
import { timingSafeEqual } from 'node:crypto';
export function previewKey(slug: string, until = Date.now() + 600000) {
  return until + '.' + keyed('campaign-preview', slug + '|' + until);
}
export function validPreview(slug: string, token: string) {
  const until = Number(token.split('.')[0]);
  if (
    !slugPattern.test(slug) ||
    !Number.isSafeInteger(until) ||
    until < Date.now() ||
    until > Date.now() + 601000
  )
    return false;
  const a = Buffer.from(token),
    b = Buffer.from(previewKey(slug, until));
  return a.length === b.length && timingSafeEqual(a, b);
}
