import type { APIRoute } from 'astro';
import { allEvents } from '../../../data/events';
import { postFromSameOrigin } from '../../../lib/registration-auth';
import { body, json, failure, deviceId } from '../../../lib/campaign/http';
import {
  reserve,
  change,
  enabled,
  limitAttempt,
} from '../../../lib/campaign/store';
export const prerender = false;
export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  if (!enabled() || !postFromSameOrigin(request))
    return json({ error: 'Campaign unavailable.' }, 403);
  try {
    const b = await body(request),
      device = deviceId(cookies.get('fde_group')?.value);
    cookies.set('fde_group', device, {
      httpOnly: true,
      secure: new URL(request.url).protocol === 'https:',
      sameSite: 'strict',
      path: '/',
      maxAge: 31536000,
    });
    if (b.action === 'reserve')
      return json(
        await reserve(String(b.slug), b, allEvents, clientAddress, device),
        201,
      );
    await limitAttempt(clientAddress, 'partner-change');
    return json(
      await change(
        String(b.manage),
        String(b.action),
        String(b.eventId),
        allEvents,
        device,
        b.itemId,
      ),
    );
  } catch (e) {
    return failure(e);
  }
};
