-- Apply after partner-campaigns.sql. Existing single-offer claims retain their original terms.
BEGIN;
ALTER TABLE fde_registration.campaign_claims
  ADD COLUMN IF NOT EXISTS item_id text,
  ADD COLUMN IF NOT EXISTS item_name text,
  ADD COLUMN IF NOT EXISTS retail_cents integer CHECK (retail_cents >= 0),
  ADD COLUMN IF NOT EXISTS dine_in boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS one_per_table boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS table_ref text,
  ADD COLUMN IF NOT EXISTS returning_attendees integer CHECK (returning_attendees BETWEEN 0 AND 50),
  ADD COLUMN IF NOT EXISTS household_history text CHECK (household_history IN ('new', 'returning', 'unknown'));
CREATE INDEX IF NOT EXISTS campaign_item_inventory
  ON fde_registration.campaign_claims(campaign, item_id)
  WHERE item_id IS NOT NULL AND state IN ('reserved', 'redeemed');
CREATE UNIQUE INDEX IF NOT EXISTS campaign_one_table
  ON fde_registration.campaign_claims(campaign, event_start, table_ref)
  WHERE table_ref IS NOT NULL;
COMMIT;
