-- CRM follow-up: client preferences for matching, contact cadence, call/message outcomes.
-- Idempotent. Apply after 20261226_viewing_scheduling.sql.
alter table crm_contacts add column if not exists deal_type varchar(24);
alter table crm_contacts add column if not exists city_id integer references cities(id) on delete set null;
alter table crm_contacts add column if not exists budget_max bigint;
alter table crm_contacts add column if not exists rooms_min integer;
alter table crm_contacts add column if not exists area_min integer;
alter table crm_contacts add column if not exists last_contacted_at timestamptz;
alter table crm_contacts add column if not exists next_action_at timestamptz;
alter table crm_contacts add column if not exists next_action varchar(200);
alter table crm_activities add column if not exists outcome varchar(24);
create index if not exists crm_contacts_next_action_idx on crm_contacts(owner_id, next_action_at);
