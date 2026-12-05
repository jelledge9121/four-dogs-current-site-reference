import { inTransaction, query } from '../registration-db';
import { safeHTML } from '../registration-core';
import { venueById } from '../../data/venues';
import { formatDate, isPublic, type Event } from '../event-system';
import { eventCalendarFile } from '../public-calendar';
import {
  audit,
  campaign,
  guestRecord,
  message,
  settleExpired,
  table,
} from './store';
import { cents, redemption, start } from './model';
const site = 'https://4dogsentertainment.com';
type Job = {
  id: string;
  registration_id: string;
  kind: string;
  manage_code: string;
  revision: string;
  attempts: number;
};
export async function refreshSchedule(catalog: Event[]) {
  const campaigns = await query<{ slug: string }>(
    'SELECT slug FROM ' +
      table +
      "campaigns WHERE status IN ('active','paused')",
  );
  for (const row of campaigns)
    await inTransaction(async (run) => {
      const c = await campaign(row.slug, run, true);
      const claims = await run<any>(
        'SELECT r.event_id,x.registration_id,x.event_start,x.schedule_changed FROM ' +
          table +
          'campaign_claims x JOIN ' +
          table +
          "registrations r ON r.id=x.registration_id WHERE x.campaign=$1 AND x.state IN ('ordinary','reserved')",
        [c.slug],
      );
      for (const x of claims) {
        const e = catalog.find((e) => e.id === x.event_id && isPublic(e));
        const changed =
          !e ||
          !e.startTime ||
          !['scheduled', 'rescheduled'].includes(e.status) ||
          +start(e) !== +x.event_start;
        if (x.schedule_changed !== changed)
          await run(
            'UPDATE ' +
              table +
              'campaign_claims SET schedule_changed=$2 WHERE registration_id=$1',
            [x.registration_id, changed],
          );
        if (changed)
          await message(
            run,
            x.registration_id,
            'schedule',
            x.event_id +
              '/' +
              (e ? e.status + '/' + e.date + '/' + e.startTime : 'unavailable'),
          );
      }
      await settleExpired(c, run, new Date());
    });
}
export function content(
  kind: string,
  r: any,
  e: Event | undefined,
  venue: ReturnType<typeof venueById>,
) {
  const management = site + '/register/campaign/?key=' + r.manage_code;
  const title =
    (
      {
        confirmation: 'Your Game Night confirmation',
        schedule: 'Your Game Night schedule changed',
        reminder: 'Your Game Night is coming up',
        cancel: 'Your registration was canceled',
        transfer: 'Your Game Night has been updated',
        attendance: 'Thanks for joining Game Night',
      } as Record<string, string>
    )[kind] || 'Your Game Night update';
  const info = [
    venue.name,
    venue.address + ', ' + venue.city + ', ' + venue.state + ' ' + venue.zip,
    e ? e.title : 'Event update',
    e
      ? formatDate(e.date) + ' · ' + (e.startTime || 'Time pending') + ' ET'
      : 'Check your confirmation for the latest schedule.',
    'Group of ' + r.group_size,
  ];
  if (r.offer)
    info.push(
      (r.item_name || r.offer) +
        (r.minimum_cents > 0 ? '. Minimum food purchase ' + cents(r.minimum_cents) : '') +
        '. One per household' +
        (r.one_per_table ? ' and table.' : '.') +
        (r.dine_in
          ? ' Dine-in only. Advance registration and verified attendance required.'
          : ''),
    );
  if (
    r.state === 'reserved' &&
    kind !== 'schedule' &&
    e &&
    ['scheduled', 'rescheduled'].includes(e.status)
  )
    info.push(
      'Show your host this single-use code: ' + redemption(r.manage_code),
    );
  info.push('Registration does not reserve a restaurant table.');
  const links = [
    ['View, change or cancel your registration', management],
    ['Directions', venue.mapUrl],
    ['Follow upcoming nights', site + '/calendar/' + venue.id + '/'],
    ['Contact Four Dogs', 'mailto:joey@4dogsentertainment.com'],
  ];
  if (e) links.push(['Add to calendar', site + eventCalendarFile(e.id)]);
  if (r.sms)
    links.push([
      'Confirm Text Club enrollment',
      'sms:8336315496?body=JOIN%20THE%20PACK',
    ]);
  return {
    subject: title + (e ? ' · ' + e.title : ''),
    text: [title, ...info, ...links.map((x) => x.join(' · '))].join('\n'),
    html:
      '<h1>' +
      safeHTML(title) +
      '</h1>' +
      (e
        ? '<img width="320" alt="' +
          safeHTML(e.imageAlt || e.title) +
          '" src="' +
          safeHTML(new URL(e.image, site).href) +
          '">'
        : '') +
      info.map((s) => '<p>' + safeHTML(s) + '</p>').join('') +
      links
        .map(
          ([label, url]) =>
            '<p><a href="' +
            safeHTML(url) +
            '">' +
            safeHTML(label) +
            '</a></p>',
        )
        .join(''),
  };
}
// Provider bindings follow the existing registration email adapter from repository history.
export async function deliver(
  job: Job,
  r: any,
  e: Event | undefined,
  venue: ReturnType<typeof venueById>,
  send: typeof fetch,
) {
  let url: string,
    body: unknown,
    headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (job.kind === 'newsletter') {
    if (!r.newsletter) return 'skipped';
    const token = process.env.MAILERLITE_API_TOKEN,
      group = process.env.MAILERLITE_NEWSLETTER_GROUP_ID;
    if (!token || !group) return 'failed';
    url = 'https://connect.mailerlite.com/api/subscribers';
    headers.Authorization = 'Bearer ' + token;
    body = { email: r.email, groups: [group] }; // No status override or resubscribe flag.
  } else {
    if (
      ['confirmation', 'transfer', 'schedule', 'reminder'].includes(job.kind) &&
      ['canceled', 'expired', 'no_show'].includes(r.state)
    )
      return 'skipped';
    if (
      job.kind === 'reminder' &&
      (!e ||
        !['scheduled', 'rescheduled'].includes(e.status) ||
        !['ordinary', 'reserved'].includes(r.state) ||
        +start(e) !== +r.event_start ||
        +start(e) <= Date.now())
    )
      return 'skipped';
    const msg = content(job.kind, r, e, venue),
      from = process.env.FDE_EMAIL_FROM;
    if (!from) return 'failed';
    if (
      process.env.FDE_EMAIL_PROVIDER === 'resend' &&
      process.env.RESEND_API_KEY
    ) {
      url = 'https://api.resend.com/emails';
      headers.Authorization = 'Bearer ' + process.env.RESEND_API_KEY;
      headers['Idempotency-Key'] = 'fde-campaign-' + job.id;
      body = { from, to: r.email, ...msg };
    } else if (
      process.env.FDE_EMAIL_PROVIDER === 'postmark' &&
      process.env.POSTMARK_SERVER_TOKEN
    ) {
      url = 'https://api.postmarkapp.com/email';
      headers['X-Postmark-Server-Token'] = process.env.POSTMARK_SERVER_TOKEN;
      body = {
        From: from,
        To: r.email,
        Subject: msg.subject,
        HtmlBody: msg.html,
        TextBody: msg.text,
        MessageStream: 'outbound',
      };
    } else return 'failed';
  }
  try {
    const response = await send(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    return response.ok ? 'sent' : response.status >= 500 ? 'review' : 'failed';
  } catch {
    return 'review';
  }
}
export async function drain(catalog: Event[], send: typeof fetch = fetch) {
  await refreshSchedule(catalog);
  if (
    process.env.FDE_CAMPAIGN_SEND_APPROVED !== 'true' ||
    (send === fetch && process.env.CONTEXT !== 'production')
  )
    return { delivery: 'disabled' };
  let processed = 0;
  for (let i = 0; i < 5; i++) {
    const job = await inTransaction(async (run) => {
      const [job] = await run<Job>(
        `SELECT m.*,x.manage_code FROM ${table}campaign_messages m JOIN ${table}campaign_claims x USING(registration_id) WHERE m.state IN ('pending','failed') AND attempts<3 AND due_at<=now() ORDER BY due_at,m.id LIMIT 1 FOR UPDATE OF m SKIP LOCKED`,
      );
      if (job)
        await run(
          'UPDATE ' +
            table +
            "campaign_messages SET state='review',attempts=attempts+1 WHERE id=$1",
          [job.id],
        );
      return job;
    });
    if (!job) break;
    const r = await guestRecord(job.manage_code),
      c = await campaign(r.campaign),
      e = catalog.find((e) => e.id === r.event_id && isPublic(e));
    const state = await deliver(job, r, e, venueById(c.venue_id), send);
    await inTransaction(async (run) => {
      await run(
        'UPDATE ' +
          table +
          "campaign_messages SET state=$2,due_at=now()+interval '15 minutes' WHERE id=$1",
        [job.id, state],
      );
      if (job.kind === 'confirmation' && ['sent', 'failed'].includes(state))
        await run(
          'UPDATE ' +
            table +
            "registrations SET email_status=$2,email_attempts=email_attempts+1,email_sent_at=CASE WHEN $2='sent' THEN now() ELSE NULL END WHERE id=$1",
          [r.id, state],
        );
      await audit(
        run,
        r.id,
        r.event_id,
        'system',
        'campaign_message_' + state,
        job.kind,
      );
    });
    processed++;
  }
  return { processed };
}
