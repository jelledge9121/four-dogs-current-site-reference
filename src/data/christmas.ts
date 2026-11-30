import edition from './christmas/2026.json';
export const campaign = edition;
export const assets = '/downloads/christmas/'+edition.year;
export const formNames = {
  entry: 'doggone-christmas-bingo-entry-'+edition.year,
  recommendation: 'doggone-christmas-lights-recommendations-'+edition.year,
};
export function entryState(now = Date.now()) {
  if (now >= Date.parse(edition.closesExclusive)) return 'closed';
  if (now < Date.parse(edition.opens)) return 'upcoming';
  return edition.rulesApproved ? 'open' : 'pending';
}
