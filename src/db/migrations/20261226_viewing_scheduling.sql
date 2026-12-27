-- Viewing scheduling: owner availability, counter-proposals, 24h reminders, no double booking.
-- Idempotent. Apply after 20261224_property_views.sql and 20261225_viewings_and_crm.sql.

alter table property_viewings alter column status type varchar(20);
alter table property_viewings add column if not exists proposed_at timestamptz;
alter table property_viewings add column if not exists reminder_day_sent boolean not null default false;

-- Two live visits cannot share one owner and one time.
create unique index if not exists viewings_owner_slot_uq
  on property_viewings (owner_id, scheduled_at)
  where status in ('requested', 'confirmed', 'reschedule_proposed');

create table if not exists viewing_availability (
  id serial primary key,
  owner_id integer not null references users(id) on delete cascade,
  weekday integer not null,
  start_minute integer not null,
  end_minute integer not null,
  slot_minutes integer not null default 30
);
create index if not exists viewing_availability_owner_idx on viewing_availability(owner_id);

INSERT INTO sms_templates (key, label, provider, method, body, variables, is_active, description) VALUES
('viewing_reminder_day', 'یادآوری یک روز مانده به بازدید', 'sms.ir', 'send',
 '{{name}} عزیز، یادآوری: بازدید «{{propertyTitle}}» تا کمتر از ۲۴ ساعت دیگر، در {{when}} است.',
 '["name","propertyTitle","when"]'::jsonb, true, 'یادآوری ۲۴ ساعت قبل برای هر دو طرف'),
('viewing_reschedule', 'پیشنهاد زمان جدید بازدید', 'sms.ir', 'send',
 '{{name}} عزیز، مالک زمان {{when}} را برای بازدید «{{propertyTitle}}» پیشنهاد داد. از بخش بازدیدها تأیید یا رد کنید.',
 '["name","propertyTitle","when"]'::jsonb, true, 'به بازدیدکننده هنگام پیشنهاد زمان جدید'),
('viewing_rescheduled', 'تغییر زمان بازدید پذیرفته شد', 'sms.ir', 'send',
 '{{name}} عزیز، بازدید «{{propertyTitle}}» به زمان {{when}} منتقل و تأیید شد.',
 '["name","propertyTitle","when"]'::jsonb, true, 'به مالک هنگام پذیرش زمان جدید')
ON CONFLICT (key) DO NOTHING;
