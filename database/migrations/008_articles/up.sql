-- Blog articles (the prototype's Blog page): written in English and Arabic, with a cover, a category, a
-- read time, shown or hidden, and one featured article at the top of the blog. The body is plain text:
-- a blank line starts a new paragraph, a line starting with "## " is a heading.
CREATE TABLE articles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The article's address on the website (/blog/<slug>); fixed once created
  slug            TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  -- A key of the blog categories (projects, management, marketing; the drop-down lists edit them later)
  category        TEXT NOT NULL CHECK (category ~ '^[a-z][a-z0-9]{1,29}$'),
  title_en        TEXT NOT NULL CHECK (char_length(btrim(title_en)) BETWEEN 1 AND 120),
  title_ar        TEXT NOT NULL CHECK (char_length(btrim(title_ar)) BETWEEN 1 AND 120),
  excerpt_en      TEXT NOT NULL CHECK (char_length(excerpt_en) <= 300),
  excerpt_ar      TEXT NOT NULL CHECK (char_length(excerpt_ar) <= 300),
  body_en         TEXT NOT NULL CHECK (char_length(body_en) <= 12000),
  body_ar         TEXT NOT NULL CHECK (char_length(body_ar) <= 12000),
  read_minutes    SMALLINT NOT NULL DEFAULT 3 CHECK (read_minutes BETWEEN 1 AND 60),
  -- A website photo (/img/...) or an uploaded picture's address
  cover           TEXT NOT NULL DEFAULT '' CHECK (char_length(cover) <= 500),
  is_visible      BOOLEAN NOT NULL DEFAULT true,
  is_featured     BOOLEAN NOT NULL DEFAULT false,
  published_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One featured article at most
CREATE UNIQUE INDEX uq_articles_featured ON articles (is_featured) WHERE is_featured;
CREATE INDEX idx_articles_visible ON articles (published_at DESC) WHERE is_visible;
CREATE TRIGGER articles_set_updated_at BEFORE UPDATE ON articles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
