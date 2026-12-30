import { entryState, opensAt, closesAt } from '../../data/january-giveaway.mjs';

export const prerender = false;
export function GET() {
  const now = Date.now();
  const state = entryState(now);
  const next = state === 'upcoming' ? opensAt : state === 'open' ? closesAt : null;
  return Response.json({ state, refreshIn: next === null ? null : next - now },
    { headers: { 'Cache-Control': 'no-store' } });
}
