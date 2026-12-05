import { allEvents } from '../../data/events';
import { venueById } from '../../data/venues';
import {
  campaign,
  eligibleList,
  enabled,
  totals,
} from '../../lib/campaign/store';
import { CampaignError, windowOpen } from '../../lib/campaign/model';
import { validPreview } from '../../lib/campaign/preview';
export async function landingData(slug: string, preview: boolean, url: URL) {
  if (!enabled()) return new Response('Campaign unavailable.', { status: 404 });
  if (preview && !validPreview(slug, url.searchParams.get('key') || ''))
    return new Response('Preview unavailable.', { status: 404 });
  let c, events, ledger;
  try {
    c = await campaign(slug);
    if (!preview && !windowOpen(c, new Date()))
      return new Response(null, {
        status: 302,
        headers: { Location: '/venues/' + venueById(c.venue_id).slug + '/' },
      });
    events = await eligibleList(c, allEvents);
    ledger = await totals(c);
  } catch (e) {
    return new Response(
      e instanceof CampaignError
        ? 'Campaign unavailable.'
        : 'The game night schedule is temporarily unavailable.',
      { status: e instanceof CampaignError ? 404 : 503 },
    );
  }
  return {
    campaign: c,
    events,
    available: ledger.available,
    items: ledger.items,
    preview,
  };
}
