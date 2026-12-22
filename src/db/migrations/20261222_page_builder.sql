-- Professional page builder: JSON document per page slug (draft + published).
create table if not exists page_builder_docs (
  id serial primary key,
  slug varchar(64) not null unique,
  title varchar(120) not null default 'صفحه اصلی',
  draft_doc jsonb not null default '{}'::jsonb,
  published_doc jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);
