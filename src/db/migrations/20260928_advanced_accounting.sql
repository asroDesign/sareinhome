CREATE TABLE IF NOT EXISTS finance_accounts (
  id serial PRIMARY KEY,
  code varchar(20) NOT NULL UNIQUE,
  name varchar(160) NOT NULL,
  type varchar(16) NOT NULL CHECK (type IN ('asset','liability','equity','revenue','expense')),
  parent_code varchar(20),
  is_system boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS finance_entries (
  id serial PRIMARY KEY,
  number integer NOT NULL UNIQUE,
  description text NOT NULL,
  ref_type varchar(32),
  ref_id integer,
  status varchar(16) NOT NULL DEFAULT 'posted' CHECK (status IN ('posted','reversed')),
  created_by integer REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS finance_entries_ref_uq ON finance_entries(ref_type, ref_id);
CREATE INDEX IF NOT EXISTS finance_entries_created_idx ON finance_entries(created_at DESC);

CREATE TABLE IF NOT EXISTS finance_lines (
  id serial PRIMARY KEY,
  entry_id integer NOT NULL REFERENCES finance_entries(id) ON DELETE CASCADE,
  account_id integer NOT NULL REFERENCES finance_accounts(id),
  debit bigint NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit bigint NOT NULL DEFAULT 0 CHECK (credit >= 0),
  counterparty_user_id integer REFERENCES users(id) ON DELETE SET NULL,
  description text,
  CHECK (debit = 0 OR credit = 0)
);
CREATE INDEX IF NOT EXISTS finance_lines_entry_idx ON finance_lines(entry_id);
CREATE INDEX IF NOT EXISTS finance_lines_account_idx ON finance_lines(account_id);
CREATE INDEX IF NOT EXISTS finance_lines_party_idx ON finance_lines(counterparty_user_id);

CREATE TABLE IF NOT EXISTS host_payout_requests (
  id serial PRIMARY KEY,
  host_id integer NOT NULL REFERENCES users(id),
  amount bigint NOT NULL CHECK (amount > 0),
  iban varchar(34) NOT NULL,
  host_note text,
  admin_note text,
  tracking_code varchar(100),
  status varchar(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','rejected','cancelled')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS host_payout_requests_host_idx ON host_payout_requests(host_id);
CREATE INDEX IF NOT EXISTS host_payout_requests_status_idx ON host_payout_requests(status);

INSERT INTO finance_accounts (code, name, type, parent_code) VALUES
  ('1', 'دارایی‌ها', 'asset', NULL),
  ('11', 'دارایی‌های جاری', 'asset', '1'),
  ('1101', 'بانک و درگاه‌های پرداخت', 'asset', '11'),
  ('1102', 'وجوه در حال تسویه', 'asset', '11'),
  ('2', 'بدهی‌ها', 'liability', NULL),
  ('21', 'بدهی‌های جاری', 'liability', '2'),
  ('2101', 'سهم میزبان در انتظار پذیرش مهمان', 'liability', '21'),
  ('2102', 'بدهی قابل پرداخت به میزبانان', 'liability', '21'),
  ('2103', 'درخواست‌های تسویه قفل‌شده', 'liability', '21'),
  ('2104', 'اعتبار کیف پول مهمانان', 'liability', '21'),
  ('3', 'حقوق صاحبان سهام', 'equity', NULL),
  ('3101', 'سرمایه و مانده افتتاحیه', 'equity', '3'),
  ('4', 'درآمدها', 'revenue', NULL),
  ('4101', 'درآمد کمیسیون رزرو', 'revenue', '4'),
  ('4102', 'درآمد خدمات و آگهی‌ها', 'revenue', '4'),
  ('5', 'هزینه‌ها', 'expense', NULL),
  ('5101', 'کارمزد درگاه و هزینه‌های پرداخت', 'expense', '5'),
  ('5102', 'هزینه بازپرداخت و تعدیلات', 'expense', '5')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, type = EXCLUDED.type, parent_code = EXCLUDED.parent_code;

-- Import the existing host wallet balance as a single opening journal entry.
-- New booking payments/releases and payout requests are journaled separately after this migration.
WITH opening_balances AS (
  SELECT u.id AS user_id, u.role,
         COALESCE(SUM(CASE WHEN w.kind = 'withdraw' THEN -w.amount ELSE w.amount END), 0)::bigint AS amount
  FROM users u
  LEFT JOIN wallet_transactions w ON w.user_id = u.id
  GROUP BY u.id
  HAVING COALESCE(SUM(CASE WHEN w.kind = 'withdraw' THEN -w.amount ELSE w.amount END), 0) > 0
), missing AS (
  SELECT ob.* FROM opening_balances ob
  WHERE NOT EXISTS (
    SELECT 1 FROM finance_entries e
    WHERE e.ref_type = 'legacy_wallet_opening' AND e.ref_id = ob.user_id
  )
), inserted AS (
  INSERT INTO finance_entries (number, description, ref_type, ref_id, created_at)
  SELECT COALESCE((SELECT MAX(number) FROM finance_entries), 1000)
         + ROW_NUMBER() OVER (ORDER BY user_id)::integer,
         'مانده افتتاحیه کیف پول میزبان', 'legacy_wallet_opening', user_id, now()
  FROM missing
  RETURNING id, ref_id
)
INSERT INTO finance_lines (entry_id, account_id, debit, credit, counterparty_user_id, description)
SELECT i.id, a.id, ob.amount, 0, ob.user_id, 'مانده افتتاحیه از کیف پول قدیمی'
FROM inserted i
JOIN opening_balances ob ON ob.user_id = i.ref_id
JOIN finance_accounts a ON a.code = '1101'
UNION ALL
SELECT i.id, a.id, 0, ob.amount, ob.user_id, CASE WHEN ob.role IN ('host','admin') THEN 'بدهی افتتاحیه میزبان' ELSE 'اعتبار افتتاحیه کیف پول مهمان' END
FROM inserted i
JOIN opening_balances ob ON ob.user_id = i.ref_id
JOIN finance_accounts a ON a.code = CASE WHEN ob.role IN ('host','admin') THEN '2102' ELSE '2104' END;
