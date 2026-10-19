-- Run once on staging, then with a backup on production BEFORE deploying this release.
-- Additive only; never calls seed or rewrites balances. Transaction rolls back on failure.
BEGIN;
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_alt varchar(240);
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS no_index boolean NOT NULL DEFAULT false;
ALTER TABLE finance_accounts ADD COLUMN IF NOT EXISTS level varchar(16);
UPDATE finance_accounts a SET level = CASE WHEN parent_code IS NULL THEN 'general'
 WHEN EXISTS (SELECT 1 FROM finance_accounts p WHERE p.code=a.parent_code AND p.parent_code IS NULL) THEN 'subsidiary' ELSE 'detail' END WHERE level IS NULL;
ALTER TABLE finance_accounts ALTER COLUMN level SET DEFAULT 'general';
ALTER TABLE finance_accounts ALTER COLUMN level SET NOT NULL;
ALTER TABLE finance_entries ADD COLUMN IF NOT EXISTS document_date date;
UPDATE finance_entries SET document_date=(created_at AT TIME ZONE 'Asia/Tehran')::date WHERE document_date IS NULL;
ALTER TABLE finance_entries ALTER COLUMN document_date SET DEFAULT (now() AT TIME ZONE 'Asia/Tehran')::date;
ALTER TABLE finance_entries ALTER COLUMN document_date SET NOT NULL;
ALTER TABLE finance_entries ADD COLUMN IF NOT EXISTS document_type varchar(20) NOT NULL DEFAULT 'automatic';
ALTER TABLE finance_entries ADD COLUMN IF NOT EXISTS idempotency_key varchar(64);
ALTER TABLE finance_entries ADD COLUMN IF NOT EXISTS attachment_reference varchar(240);
CREATE UNIQUE INDEX IF NOT EXISTS finance_entries_idempotency_key_unique ON finance_entries(idempotency_key);
CREATE INDEX IF NOT EXISTS finance_entries_document_date_idx ON finance_entries(document_date);
CREATE TABLE IF NOT EXISTS finance_audit (
 id serial PRIMARY KEY, actor_id integer REFERENCES users(id), action varchar(40) NOT NULL,
 entity_id integer, detail jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS properties_public_slug_idx ON properties(slug) WHERE status='published';
CREATE INDEX IF NOT EXISTS properties_comparable_idx ON properties(category_id, city_id, area) WHERE status='published';
COMMIT;
