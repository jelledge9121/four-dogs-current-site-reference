import { randomUUID, timingSafeEqual } from 'node:crypto';
import { privateHeaders } from '../registration-auth';
import { CampaignError, fail } from './model';
export const json = (v: unknown, status = 200) =>
  Response.json(v, { status, headers: privateHeaders() });
export function failure(e: unknown) {
  if (e instanceof CampaignError) return json({ error: e.message }, e.status);
  if ((e as any)?.code === '23505')
    return json(
      {
        error:
          'A registration or check already exists. Open your saved confirmation.',
      },
      409,
    );
  if ((e as Error)?.message?.startsWith('Too many requests'))
    return json({ error: 'Please try again later.' }, 429);
  return json(
    { error: 'This request could not be completed. Please try again.' },
    503,
  );
}
export async function body(req: Request, max = 8000) {
  if (!req.headers.get('content-type')?.startsWith('application/json'))
    fail('Use the campaign form.', 415);
  const reader = req.body?.getReader();
  if (!reader) return fail('Empty request.', 400);
  const bytes = new Uint8Array(max);
  let pos = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (pos + value.length > max) {
      await reader.cancel();
      fail('Request too large.', 413);
    }
    bytes.set(value, pos);
    pos += value.length;
  }
  try {
    const obj = JSON.parse(new TextDecoder().decode(bytes.subarray(0, pos)));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw Error();
    return obj;
  } catch {
    return fail('Invalid request.', 400);
  }
}
export function authorized(req: Request) {
  const key = process.env.FDE_CAMPAIGN_BRIDGE_KEY || '';
  const presented = Buffer.from(req.headers.get('authorization') || ''),
    expected = Buffer.from('Bearer ' + key);
  return (
    key.length >= 32 &&
    presented.length === expected.length &&
    timingSafeEqual(presented, expected)
  );
}
export function deviceId(existing?: string) {
  return existing && /^[a-f0-9-]{36}$/.test(existing) ? existing : randomUUID();
}
