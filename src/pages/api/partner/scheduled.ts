import type { APIRoute } from 'astro';
import { allEvents } from '../../../data/events';
import { authorized, json, failure } from '../../../lib/campaign/http';
import { enabled } from '../../../lib/campaign/store';
import { drain } from '../../../lib/campaign/communications';
export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  if (!enabled() || !authorized(request))
    return json({ error: 'Unavailable.' }, 403);
  try {
    return json(await drain(allEvents));
  } catch (e) {
    return failure(e);
  }
};
