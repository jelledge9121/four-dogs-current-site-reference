// Shared by the registration page and the Netlify POST guard. January is on EST.
export const entry = Object.freeze({
  form: 'doggone-rewind-bingo-entry-2027',
  opens: '2027-01-01T00:00:00-05:00',
  closesExclusive: '2027-02-01T00:00:00-05:00',
  draw: '2027-02-02',
  prize: 'One $25 gift card to a Four Dogs Entertainment partner venue',
  // Use the official Four Dogs Page until the original post permalink is available.
  announcement: '',
});

export const opensAt = Date.parse(entry.opens);
export const closesAt = Date.parse(entry.closesExclusive);
export const numberOnCard = (value = '') => /^(0[1-9]|10)$/.test(value);

export function entryState(now = Date.now()) {
  if (now < opensAt) return 'upcoming';
  return now >= opensAt && now < closesAt ? 'open' : 'closed';
}

export function productionHost(hostname = '') {
  return ['4dogsentertainment.com', 'www.4dogsentertainment.com'].includes(hostname);
}
