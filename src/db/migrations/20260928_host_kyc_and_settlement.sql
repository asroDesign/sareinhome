CREATE TABLE IF NOT EXISTS host_profiles (
  id SERIAL PRIMARY KEY,
  host_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  entity_type VARCHAR(16) NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('individual', 'legal')),
  identity_status VARCHAR(20) NOT NULL DEFAULT 'incomplete' CHECK (identity_status IN ('incomplete', 'submitted', 'verified', 'needs_info')),
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  account_holder VARCHAR(200),
  bank_account VARCHAR(40),
  iban VARCHAR(34),
  commission_rate INTEGER CHECK (commission_rate IS NULL OR commission_rate BETWEEN 0 AND 50),
  payout_limit BIGINT CHECK (payout_limit IS NULL OR payout_limit >= 0),
  activity_blocked BOOLEAN NOT NULL DEFAULT TRUE,
  block_reason TEXT,
  admin_note TEXT,
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS host_profiles_status_idx ON host_profiles(identity_status);

CREATE TABLE IF NOT EXISTS host_documents (
  id SERIAL PRIMARY KEY,
  host_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(160) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('requested', 'pending', 'approved', 'rejected')),
  required BOOLEAN NOT NULL DEFAULT FALSE,
  blocks_activity BOOLEAN NOT NULL DEFAULT FALSE,
  request_note TEXT,
  review_note TEXT,
  file_name VARCHAR(240),
  mime_type VARCHAR(100),
  file_data TEXT,
  uploaded_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS host_documents_host_idx ON host_documents(host_id);
CREATE INDEX IF NOT EXISTS host_documents_status_idx ON host_documents(status);

-- Existing daily-rental hosts must complete identity verification before using host tools.
INSERT INTO host_profiles (host_id)
SELECT id FROM users WHERE role = 'host'
ON CONFLICT (host_id) DO NOTHING;
