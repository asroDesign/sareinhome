-- SMS detailed error logging + advanced ticketing (assignment, departments,
-- internal staff notes, open/close audit). Idempotent where possible.

alter table sms_logs add column if not exists provider_status varchar(32);
alter table sms_logs add column if not exists provider_message_id varchar(64);
alter table sms_logs add column if not exists http_status integer;
alter table sms_logs add column if not exists error_code varchar(32);
alter table sms_logs add column if not exists error_message text;
alter table sms_logs add column if not exists response text;
create index if not exists sms_logs_provider_idx on sms_logs(provider);
create index if not exists sms_logs_status_idx on sms_logs(status);
create index if not exists sms_logs_created_idx on sms_logs(created_at);

alter table tickets add column if not exists assigned_to integer references users(id) on delete set null;
alter table tickets add column if not exists department varchar(32) not null default 'support';
alter table tickets add column if not exists updated_at timestamptz not null default now();
alter table tickets add column if not exists closed_at timestamptz;
alter table tickets add column if not exists closed_by integer references users(id) on delete set null;
create index if not exists tickets_assigned_to_idx on tickets(assigned_to);
create index if not exists tickets_department_idx on tickets(department);

alter table ticket_messages add column if not exists author_id integer references users(id) on delete set null;
alter table ticket_messages add column if not exists is_internal boolean not null default false;
create index if not exists ticket_messages_ticket_idx on ticket_messages(ticket_id);
