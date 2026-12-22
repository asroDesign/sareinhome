-- Daily-stay inquiry windows:
--  * inquiries get a 20-minute response window (expires_at).
--  * inquiry_responses get a host-set validity window (expires_at).
--  * inquiry_invites: short token links sent to hosts by SMS (no login).

alter table inquiries add column if not exists user_id integer references users(id) on delete set null;
alter table inquiries add column if not exists expires_at timestamptz not null default now();
-- Backfill: existing open inquiries get created_at + 20 minutes.
update inquiries set expires_at = created_at + interval '20 minutes' where expires_at <= created_at;
update inquiries set status = 'expired' where status = 'open' and expires_at <= now();

alter table inquiry_responses add column if not exists expires_at timestamptz;
create index if not exists inquiry_responses_inquiry_idx on inquiry_responses(inquiry_id);

create table if not exists inquiry_invites (
  id serial primary key,
  token varchar(24) not null unique,
  inquiry_id integer not null references inquiries(id) on delete cascade,
  host_id integer not null references users(id),
  status varchar(16) not null default 'pending',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint inquiry_invites_unique unique (inquiry_id, host_id)
);
