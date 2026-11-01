-- The Saved Gallery (the prototype's media library): every photo and video link the website can use.
-- Photos are the website's own files (origin site, under /img) or pictures uploaded in the dashboard
-- (origin upload, kept in `attachments`); videos are YouTube or Vimeo links. The places that show a
-- photo keep its address (src, or another of its sizes in urls) and a video's link, so where each one
-- is used is worked out from those by the Dashboard API. A deleted one is kept, hidden.

CREATE TABLE media (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type           TEXT NOT NULL CHECK (type IN ('photo', 'video')),
  origin         TEXT NOT NULL CHECK (origin IN ('site', 'upload', 'link')),
  -- A photo's address; a video's cover picture ('' = none)
  src            TEXT NOT NULL DEFAULT '' CHECK (char_length(src) <= 500),
  -- A photo's addresses by size: { "small": …, "medium": …, "large": … } (the ones it has)
  urls           JSONB NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(urls) = 'object'),
  -- A video's link
  url            TEXT NOT NULL DEFAULT '' CHECK (char_length(url) <= 300),
  file_name      TEXT NOT NULL DEFAULT '' CHECK (char_length(file_name) <= 255),
  -- A photo's description for people who can't see it; a video's title
  alt_en         TEXT NOT NULL DEFAULT '' CHECK (char_length(alt_en) <= 140),
  alt_ar         TEXT NOT NULL DEFAULT '' CHECK (char_length(alt_ar) <= 140),
  -- A logo is shown whole, on a light or dark background
  logo           TEXT NOT NULL DEFAULT '' CHECK (logo IN ('', 'light', 'dark')),
  size_bytes     INTEGER CHECK (size_bytes > 0),
  width          INTEGER,
  height         INTEGER,
  attachment_id  UUID REFERENCES attachments(id) ON DELETE SET NULL,
  created_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at     TIMESTAMPTZ,
  CHECK ((type = 'photo' AND origin IN ('site', 'upload') AND src <> '') OR (type = 'video' AND origin = 'link' AND url <> ''))
);
CREATE UNIQUE INDEX uq_media_photo ON media (src) WHERE type = 'photo' AND deleted_at IS NULL;
CREATE UNIQUE INDEX uq_media_video ON media (url) WHERE type = 'video' AND deleted_at IS NULL;
CREATE INDEX idx_media_created ON media (created_at DESC) WHERE deleted_at IS NULL;
CREATE TRIGGER media_set_updated_at BEFORE UPDATE ON media FOR EACH ROW EXECUTE FUNCTION set_updated_at();
