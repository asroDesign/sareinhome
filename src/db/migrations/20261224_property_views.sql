-- One view per visitor per listing. Idempotent.
create table if not exists property_views (
  property_id integer not null references properties(id) on delete cascade,
  viewer_key varchar(80) not null,
  created_at timestamptz not null default now(),
  primary key (property_id, viewer_key)
);
