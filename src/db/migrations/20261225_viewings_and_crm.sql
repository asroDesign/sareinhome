-- Property viewing appointments and the agent CRM. Idempotent.
create table if not exists property_viewings (
  id serial primary key,
  property_id integer not null references properties(id) on delete cascade,
  requester_id integer not null references users(id) on delete cascade,
  owner_id integer not null references users(id) on delete cascade,
  scheduled_at timestamptz not null,
  status varchar(16) not null default 'requested',
  note text,
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists viewings_owner_idx on property_viewings(owner_id, scheduled_at);
create index if not exists viewings_requester_idx on property_viewings(requester_id);

create table if not exists crm_contacts (
  id serial primary key,
  owner_id integer not null references users(id) on delete cascade,
  user_id integer references users(id) on delete set null,
  name varchar(128) not null,
  phone varchar(32),
  category varchar(16) not null default 'new',
  source varchar(16) not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists crm_contacts_owner_idx on crm_contacts(owner_id, category);

create table if not exists crm_contact_properties (
  contact_id integer not null references crm_contacts(id) on delete cascade,
  property_id integer not null references properties(id) on delete cascade,
  primary key (contact_id, property_id)
);

create table if not exists crm_contact_case_files (
  contact_id integer not null references crm_contacts(id) on delete cascade,
  case_file_id integer not null references case_files(id) on delete cascade,
  primary key (contact_id, case_file_id)
);

create table if not exists crm_activities (
  id serial primary key,
  contact_id integer not null references crm_contacts(id) on delete cascade,
  owner_id integer not null references users(id) on delete cascade,
  kind varchar(12) not null,
  body text not null,
  due_at timestamptz,
  done boolean not null default false,
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists crm_activities_due_idx on crm_activities(owner_id, due_at);
