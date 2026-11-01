-- Website sections (the prototype's "website forms"): each settings-style section of tam.com.qa is one
-- JSON document (General Settings, About the Group, Contact & Working Hours, Link Control, and the
-- headings above the list sections), checked against its own schema by the Dashboard API. Every save
-- is kept in the history. The list sections (Group Companies, Fields of Work, Partners in Success,
-- Photos and Videos) keep one row per item.

CREATE TABLE site_sections (
  key         TEXT PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9-]{1,39}$'),
  -- For pictures uploaded to a section (attachments' owner id)
  id          UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  data        JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  updated_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE site_section_history (
  id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key       TEXT NOT NULL REFERENCES site_sections(key) ON DELETE CASCADE,
  data      JSONB NOT NULL,
  saved_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  saved_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_site_section_history ON site_section_history (key, saved_at DESC);

CREATE TABLE site_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section     TEXT NOT NULL CHECK (section IN ('companies', 'fields', 'partners', 'gallery')),
  data        JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  is_visible  BOOLEAN NOT NULL DEFAULT true,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_site_items_section ON site_items (section, sort_order);
CREATE TRIGGER site_items_set_updated_at BEFORE UPDATE ON site_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
