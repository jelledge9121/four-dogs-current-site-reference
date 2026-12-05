import type { APIRoute } from 'astro';
import { privacyOptOut } from '../../../lib/browser-analytics';
import { postFromSameOrigin } from '../../../lib/registration-auth';
import { body, json, failure } from '../../../lib/campaign/http';
import {
  campaign,
  enabled,
  table,
  limitAttempt,
} from '../../../lib/campaign/store';
import { query } from '../../../lib/registration-db';
import { windowOpen } from '../../../lib/campaign/model';
export const prerender = false;
export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (
    !enabled() ||
    !postFromSameOrigin(request) ||
    privacyOptOut(request.headers)
  )
    return new Response(null, { status: 204 });
  try {
    const b = await body(request, 450);
    if (!['visit', 'view', 'select', 'start'].includes(b.metric))
      return json({ error: 'Invalid metric' }, 400);
    await limitAttempt(clientAddress, 'partner-metric-' + b.metric);
    const c = await campaign(b.slug);
    if (!windowOpen(c, new Date())) return new Response(null, { status: 204 });
    await query(
      `INSERT INTO ${table}campaign_metrics(campaign,day,metric,source,total) VALUES($1,(now() AT TIME ZONE 'America/New_York')::date,$2,$3,1)
 ON CONFLICT(campaign,day,metric,source) DO UPDATE SET total=${table}campaign_metrics.total+1`,
      [
        c.slug,
        b.metric,
        b.source === c.config.utmSource
          ? c.config.utmSource
          : 'direct_or_unknown',
      ],
    );
    return new Response(null, { status: 204 });
  } catch (e) {
    return failure(e);
  }
};
