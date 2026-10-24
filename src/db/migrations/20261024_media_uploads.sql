BEGIN;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS cover_image text;
ALTER TABLE blog_categories ADD COLUMN IF NOT EXISTS cover_image text;

CREATE TABLE IF NOT EXISTS media_assets (
  id varchar(36) PRIMARY KEY,
  mime_type varchar(80) NOT NULL,
  original_name varchar(240) NOT NULL,
  data_base64 text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  uploader_id integer NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS media_assets_uploader_idx ON media_assets(uploader_id);
CREATE INDEX IF NOT EXISTS media_assets_created_idx ON media_assets(created_at);

COMMIT;
