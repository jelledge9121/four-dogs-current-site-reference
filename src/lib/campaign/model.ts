import { createHash, createHmac } from 'node:crypto';
import { Temporal } from '@js-temporal/polyfill';
import {
  addDays,
  isPublic,
  localDateTime,
  localToday,
  needsTicket,
  type Event,
} from '../event-system';
import type { Venue } from '../../data/venues';

export type PromotionalItem = {
  id: string;
  name: string;
  description: string;
  image?: string;
  retailCents: number;
  reimbursementCents: number;
  active: boolean;
  limit: number | null;
};
export type Config = {
  items?: PromotionalItem[];
  reimbursementBudgetCents?: number;
  dineIn?: boolean;
  onePerTable?: boolean;
  offerIntro?: string;
  tagline?: string;
  venueLogo?: string;
  verifiedAdCents?: number | null;
  title: string;
  intro: string;
  headline: string;
  offer: string;
  cta: string;
  photo: string;
  photoAlt: string;
  channel: string;
  utmSource: string;
  startDate: string | null;
  endDate: string | null;
  weeks: number;
  weekday: number;
  time: string;
  mode: 'automatic' | 'selected';
  include: string[];
  exclude: string[];
  firstTime: boolean;
  releaseCanceled: boolean;
  releaseExpired: boolean;
  releaseNoShow: boolean;
  capacity: number;
  unitCents: number;
  minimumCents: number;
  adCents: number;
  budgetCents: number;
  distribution: number;
  manager: string;
  targets: Record<string, number>;
};
export type Campaign = {
  slug: string;
  venue_id: string;
  status: 'draft' | 'active' | 'paused' | 'archived';
  version: number;
  config: Config;
};
export class CampaignError extends Error {
  constructor(
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}
export const fail = (message: string, status = 409): never => {
  throw new CampaignError(message, status);
};
export const slugPattern = /^[a-z0-9][a-z0-9-]{0,59}$/;
export const cents = (v: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    v / 100,
  );
export function validateConfig(c: Config, active: boolean) {
  if (!c || typeof c !== 'object') fail('Check campaign settings.', 400);
  for (const field of [
    'title',
    'intro',
    'headline',
    'offer',
    'cta',
    'photoAlt',
  ] as const)
    if (
      typeof c[field] !== 'string' ||
      !c[field].trim() ||
      c[field].length > 600
    )
      fail('Complete the ' + field + ' field.', 400);
  if (
    c.verifiedAdCents != null &&
    (!Number.isSafeInteger(c.verifiedAdCents) ||
      c.verifiedAdCents < 0 ||
      c.verifiedAdCents > c.budgetCents)
  )
    fail('Check recorded advertising expenditure.', 400);
  if (
    c.venueLogo &&
    !/^\/images\/[a-zA-Z0-9/_-]+\.(?:png|webp|jpe?g)$/.test(c.venueLogo)
  )
    fail('Choose an approved venue logo.', 400);
  if (
    !/^\/images\/[a-zA-Z0-9/_-]+\.(?:png|webp|jpe?g)$/.test(c.photo) ||
    typeof c.manager !== 'string' ||
    c.manager.length > 100
  )
    fail('Check the approved photo and manager.', 400);
  for (const v of [c.channel, c.utmSource])
    if (typeof v !== 'string' || !/^[a-z0-9_-]{1,60}$/.test(v))
      fail('Use a short campaign source and channel.', 400);
  for (const f of [
    'capacity',
    'unitCents',
    'minimumCents',
    'adCents',
    'budgetCents',
    'distribution',
    'weeks',
    'weekday',
  ] as const)
    if (!Number.isSafeInteger(c[f]) || c[f] < 0 || c[f] > 100000000)
      fail('Check the value for ' + f + '.', 400);
  if (
    c.weekday > 7 ||
    c.weeks < 1 ||
    c.weeks > 104 ||
    c.adCents > c.budgetCents
  )
    fail('Check the schedule and budget.', 400);
  if (c.time) {
    try {
      localDateTime('2026-01-01', c.time);
    } catch {
      fail('Enter a valid local time.', 400);
    }
  }
  if (!['automatic', 'selected'].includes(c.mode))
    fail('Choose an event selection mode.', 400);
  for (const v of [c.include, c.exclude])
    if (
      !Array.isArray(v) ||
      v.length > 500 ||
      v.some((id) => typeof id !== 'string' || !/^[\w-]{1,120}$/.test(id))
    )
      fail('Invalid event selection.', 400);
  for (const v of [
    c.firstTime,
    c.releaseCanceled,
    c.releaseExpired,
    c.releaseNoShow,
  ])
    if (typeof v !== 'boolean')
      fail('Check eligibility and release rules.', 400);
  for (const date of [c.startDate, c.endDate])
    if (date !== null) {
      try {
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          Temporal.PlainDate.from(date).toString() !== date
        )
          throw Error();
      } catch {
        fail('Choose valid campaign dates.', 400);
      }
    }
  if (
    (active && (!c.startDate || !c.endDate)) ||
    (c.startDate && c.endDate && c.endDate < c.startDate)
  )
    fail('Set the approved campaign dates.', 400);
  for (const name of [
    'registrations',
    'attending',
    'newAttendees',
    'returns',
    'spendCents',
    'acquisitionCents',
  ])
    if (!Number.isSafeInteger(c.targets?.[name]) || c.targets[name] < 0)
      fail('Check the internal targets.', 400);
  const money = (v: unknown): v is number =>
    typeof v === 'number' &&
    Number.isSafeInteger(v) &&
    v >= 0 &&
    v <= 100000000;
  if (
    c.reimbursementBudgetCents !== undefined &&
    !money(c.reimbursementBudgetCents)
  )
    fail('Check the reimbursement budget.', 400);
  for (const value of [c.dineIn, c.onePerTable])
    if (value !== undefined && typeof value !== 'boolean')
      fail('Check redemption conditions.', 400);
  for (const value of [c.offerIntro, c.tagline])
    if (
      value !== undefined &&
      (typeof value !== 'string' || value.length > 600)
    )
      fail('Check offer copy.', 400);
  if (c.items !== undefined) {
    if (!Array.isArray(c.items) || c.items.length > 30)
      fail('Use up to 30 promotional items.', 400);
    const ids = new Set<string>();
    for (const item of c.items) {
      if (
        !item ||
        typeof item.id !== 'string' ||
        !slugPattern.test(item.id) ||
        ids.has(item.id) ||
        typeof item.name !== 'string' ||
        !item.name.trim() ||
        item.name.length > 100 ||
        typeof item.description !== 'string' ||
        !item.description.trim() ||
        item.description.length > 600 ||
        !money(item.retailCents) ||
        !money(item.reimbursementCents) ||
        typeof item.active !== 'boolean' ||
        (item.limit !== null && !money(item.limit)) ||
        (item.image !== undefined &&
          (typeof item.image !== 'string' ||
            !/^\/images\/[a-zA-Z0-9/_-]+\.(?:png|webp|jpe?g)$/.test(
              item.image,
            )))
      )
        fail('Check promotional item names, prices and availability.', 400);
      ids.add(item.id);
    }
  }
  return c;
}
export function windowOpen(c: Campaign, now: Date) {
  const day = localToday(now);
  return (
    c.status === 'active' &&
    !!c.config.startDate &&
    !!c.config.endDate &&
    day >= c.config.startDate &&
    day <= c.config.endDate
  );
}
export function matches(c: Campaign, e: Event, v: Venue) {
  const k = c.config;
  if (
    !v.active ||
    e.venueId !== v.id ||
    e.venueId !== c.venue_id ||
    !isPublic(e) ||
    !e.startTime ||
    needsTicket(e) ||
    e.admission.soldOut ||
    !['scheduled', 'rescheduled'].includes(e.status) ||
    k.exclude.includes(e.id) ||
    (k.startDate && e.date < k.startDate) ||
    (k.endDate && e.date > k.endDate)
  )
    return false;
  if (k.include.includes(e.id)) return true;
  return (
    k.mode === 'automatic' &&
    (!k.weekday || Temporal.PlainDate.from(e.date).dayOfWeek === k.weekday) &&
    (!k.time || k.time === e.startTime)
  );
}
export const start = (e: Event) =>
  new Date(
    localDateTime(e.date, e.startTime!, e.dstDisambiguation).epochMilliseconds,
  );
export const end = (e: Event) =>
  new Date(
    localDateTime(
      e.endTime ? e.endDate || e.date : addDays(e.date, 1),
      e.endTime || '12:00 AM',
      e.dstDisambiguation,
    ).epochMilliseconds,
  );
export const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');
export const keyed = (purpose: string, value: string) =>
  createHmac('sha256', process.env.FDE_SESSION_SECRET!)
    .update(purpose + '\0' + value)
    .digest('hex');
export const redemption = (privateCode: string) =>
  keyed('campaign-redemption', privateCode).slice(0, 16).toUpperCase();
export function campaignUrl(c: Campaign) {
  const url = new URL(
    c.slug === 'mill' ? '/mill/' : '/campaigns/' + c.slug + '/',
    'https://4dogsentertainment.com',
  );
  url.search = new URLSearchParams({
    utm_source: c.config.utmSource,
    utm_medium: c.config.channel,
    utm_campaign: c.slug,
  }).toString();
  return url.href;
}
