import type { APIRoute } from 'astro';
import { allEvents } from '../../../data/events';
import { authorized, body, json, failure } from '../../../lib/campaign/http';
import { enabled } from '../../../lib/campaign/store';
import { operations } from '../../../lib/campaign/operations';
export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  if (!enabled() || !authorized(request))
    return json({ error: 'Unavailable.' }, 403);
  try {
    const { actor, command } = await body(request, 65000);
    if (
      !actor ||
      typeof actor.id !== 'string' ||
      typeof actor.owner !== 'boolean' ||
      !Array.isArray(actor.events)
    )
      return json({ error: 'Invalid scope.' }, 403);
    return json(await operations(command, actor, allEvents));
  } catch (e) {
    return failure(e);
  }
};
