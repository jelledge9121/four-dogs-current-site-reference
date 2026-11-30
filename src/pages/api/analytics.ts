import type { APIRoute } from 'astro';
import { bookingAccepted, inquiryTypes, isAnalyticsAction } from '../../lib/analytics-actions';

export const prerender = false;
const productionId = 'G-VH6V7S6QGT';
const reply = (status: number) => new Response(null, { status });

export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get('origin') !== url.origin) return reply(403);
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return reply(204);
  const production = url.hostname === '4dogsentertainment.com' || url.hostname === 'www.4dogsentertainment.com';
  const preview = /^deploy-preview-\d+--4dogsentertainment\.netlify\.app$/.test(url.hostname);
  if (!production && !preview) return reply(404);

  const measurementId = production ? productionId : process.env.GA4_PREVIEW_MEASUREMENT_ID;
  const secret = production ? process.env.GA4_API_SECRET : process.env.GA4_PREVIEW_API_SECRET;
  if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId) || !secret || (preview && measurementId === productionId)) return reply(503);
  if (request.headers.get('content-type') !== 'application/json') return reply(415);

  let input;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    const bytes = new Uint8Array(512);
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > bytes.length) {
        await reader.cancel();
        return reply(413);
      }
      bytes.set(value, length);
      length += value.length;
    }
    input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  } catch {
    return reply(400);
  }
  const { action, inquiry_type, client_id } = input ?? {};
  if (!isAnalyticsAction(action)) return reply(400);
  if (typeof client_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(client_id)) return reply(400);
  const params = {
    action,
    ...(action === bookingAccepted && inquiryTypes.includes(inquiry_type) ? { inquiry_type } : {}),
    ...(preview ? { debug_mode: 1, engagement_time_msec: 1, session_id: parseInt(client_id.slice(0, 8), 16) || 1 } : {}),
  };
  const target = new URL('https://www.google-analytics.com/mp/collect');
  target.searchParams.set('measurement_id', measurementId);
  target.searchParams.set('api_secret', secret);
  try {
    const result = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id,
        consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
        events: [{ name: 'four_dogs_action', params }],
      }),
      signal: AbortSignal.timeout(3500),
    });
    return reply(result.ok ? 204 : 502);
  } catch {
    return reply(502);
  }
};
