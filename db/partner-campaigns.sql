-- Apply explicitly, after registration-schema.sql, inside the approved registration database.
BEGIN;
CREATE TABLE IF NOT EXISTS fde_registration.campaigns (
 slug text PRIMARY KEY CHECK(slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
 venue_id text NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','archived')),
 version integer NOT NULL DEFAULT 1,
 config jsonb NOT NULL,
 CHECK (status <> 'active' OR (config->>'startDate' IS NOT NULL AND config->>'endDate' IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS fde_registration.campaign_claims (
 registration_id text PRIMARY KEY REFERENCES fde_registration.registrations(id),
 campaign text NOT NULL REFERENCES fde_registration.campaigns(slug),
 manage_code text NOT NULL UNIQUE, identity_key text NOT NULL, redemption_hash text NOT NULL UNIQUE,
 state text NOT NULL CHECK(state IN ('reserved','redeemed','canceled','expired','no_show','ordinary')),
 holds_slot boolean NOT NULL, unit_cents integer NOT NULL CHECK(unit_cents>=0),
 offer text NOT NULL, minimum_cents integer NOT NULL CHECK(minimum_cents>=0),
 first_time boolean NOT NULL, source text NOT NULL,
 schedule_changed boolean NOT NULL DEFAULT false, event_start timestamptz NOT NULL, event_end timestamptz NOT NULL,
 decision_at timestamptz, new_attendees integer CHECK(new_attendees BETWEEN 0 AND 50),
 receipt text, newsletter boolean NOT NULL DEFAULT false, sms boolean NOT NULL DEFAULT false,
 contact_phone text, verified_sales_cents integer CHECK(verified_sales_cents>=0)
);
CREATE UNIQUE INDEX IF NOT EXISTS campaign_one_claim ON fde_registration.campaign_claims(campaign,identity_key)
 WHERE state IN ('reserved','redeemed');
CREATE INDEX IF NOT EXISTS campaign_ledger ON fde_registration.campaign_claims(campaign,state);
CREATE TABLE IF NOT EXISTS fde_registration.campaign_messages (
 id bigserial PRIMARY KEY, registration_id text NOT NULL REFERENCES fde_registration.registrations(id),
 kind text NOT NULL, revision text NOT NULL, due_at timestamptz NOT NULL DEFAULT now(),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sent','failed','review','skipped')),
 attempts integer NOT NULL DEFAULT 0, UNIQUE(registration_id,kind,revision)
);
CREATE TABLE IF NOT EXISTS fde_registration.campaign_metrics (
 campaign text NOT NULL REFERENCES fde_registration.campaigns(slug), day date NOT NULL,
 metric text NOT NULL, source text NOT NULL, total integer NOT NULL DEFAULT 0,
 PRIMARY KEY(campaign,day,metric,source)
);
CREATE TABLE IF NOT EXISTS fde_registration.campaign_returns (
 campaign text NOT NULL REFERENCES fde_registration.campaigns(slug), identity_key text NOT NULL,
 event_id text NOT NULL, verified_at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL,
 PRIMARY KEY(campaign,identity_key,event_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS campaign_venue_receipt ON fde_registration.campaign_claims(campaign,event_start,receipt) WHERE receipt IS NOT NULL;
COMMIT;
