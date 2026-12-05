export const config = { schedule: '*/5 * * * *' };
export default async function () {
  if (
    process.env.CONTEXT !== 'production' ||
    process.env.FDE_PARTNER_CAMPAIGNS !== 'true'
  )
    return;
  const key = process.env.FDE_CAMPAIGN_BRIDGE_KEY;
  if (!key || key.length < 32) return;
  const response = await fetch(
    'https://4dogsentertainment.com/api/partner/scheduled/',
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      redirect: 'error',
      signal: AbortSignal.timeout(55000),
    },
  );
  if (!response.ok) throw Error('Campaign maintenance unavailable.');
}
