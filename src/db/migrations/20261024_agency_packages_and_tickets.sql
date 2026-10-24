ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS agency_id integer REFERENCES agencies(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS orders_agency_status_idx ON orders(agency_id, status);

ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS user_id integer REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS agency_id integer REFERENCES agencies(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS tickets_agency_created_idx ON tickets(agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS tickets_user_created_idx ON tickets(user_id, created_at DESC);

INSERT INTO sms_templates (key, label, provider, method, body, variables, is_active, description)
VALUES (
  'agency_invoice',
  'صورتحساب پکیج آژانس',
  'sms.ir',
  'send',
  '{{managerName}} گرامی، صورتحساب {{packageName}} برای آژانس {{agencyName}} به مبلغ {{amount}} تومان صادر شد. مشاهده و پیگیری: {{invoiceUrl}}',
  '["managerName", "agencyName", "packageName", "amount", "invoiceUrl"]'::jsonb,
  true,
  'لینک صورتحساب نقدی پکیج به مدیر آژانس'
)
ON CONFLICT (key) DO NOTHING;
