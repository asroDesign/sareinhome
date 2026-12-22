-- Admin-driven listing renewal, independent of package duration.
create table if not exists property_renewals (
  id serial primary key,
  property_id integer not null references properties(id) on delete cascade,
  admin_id integer references users(id) on delete set null,
  previous_expires_at timestamptz,
  new_expires_at timestamptz not null,
  days integer,
  reason text,
  created_at timestamptz not null default now()
);
create index if not exists property_renewals_property_idx on property_renewals(property_id);
