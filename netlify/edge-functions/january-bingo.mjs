import { entry, entryState, numberOnCard, productionHost } from '../../src/data/january-giveaway.mjs';

export const config = {
  path: ['/january-bingo', '/january-bingo/*'],
  method: 'POST',
};

const reject = (status, message) => new Response(
  message + ' No entry was recorded. Return to the January Bingo page to continue.',
  { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } },
);

export default async function handle(request, context) {
  const url = new URL(request.url);
  if (!productionHost(url.hostname) || (context.deploy?.context && context.deploy.context !== 'production')) {
    return reject(403, 'Preview submissions are disabled.');
  }
  if (!/^\/january-bingo\/(forms|entry-received)\/?$/.test(url.pathname)) {
    return reject(404, 'Please use the January Bingo entry form.');
  }
  const state = entryState();
  if (state === 'upcoming') return reject(403, 'Entries open January 1, 2027 at midnight Eastern.');
  if (state !== 'open') return reject(410, 'The January drawing is closed.');
  const data = await request.clone().formData().catch(() => null);
  if (!data || data.get('form-name') !== entry.form || data.get('bot-field')) {
    return reject(400, 'Please use the January Bingo entry form.');
  }

  const uniqueText = (name, max) => {
    const values = data.getAll(name);
    return values.length === 1 && typeof values[0] === 'string' &&
      values[0].length <= max && values[0].trim() && !/[\r\n]/.test(values[0]);
  };
  if (!uniqueText('name', 120) || !uniqueText('city', 100) || !uniqueText('facebook-name', 120)) {
    return reject(422, 'Check your name, city and Facebook display name.');
  }
  if (!uniqueText('email', 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.get('email'))) {
    return reject(422, 'Check your email address.');
  }
  if (!uniqueText('card', 2) || !numberOnCard(data.get('card'))) {
    return reject(422, 'Choose a card from 01 to 10.');
  }
  if (!['completed', 'eligible', 'consent'].every(name =>
    data.getAll(name).length === 1 && data.get(name) === 'yes')) {
    return reject(422, 'Check the three required confirmations.');
  }
  // Use the same native Forms storage as Christmas. Only the original request is forwarded.
  return context.next();
}
