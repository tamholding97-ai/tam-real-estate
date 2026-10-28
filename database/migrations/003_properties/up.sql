-- Properties (brief §4): the projects TAM leases, sells and manages with their occupancy, the units in
-- them, and the website's property listings (the cards and property pages on tam.com.qa).

-- ---------------------------------------------------------------- projects

CREATE TABLE projects (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Short code used in unit codes (WW-V-034, VB26-1204)
  code          TEXT NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{0,11}$'),
  name_en       TEXT NOT NULL CHECK (char_length(btrim(name_en)) BETWEEN 1 AND 120),
  name_ar       TEXT NOT NULL CHECK (char_length(btrim(name_ar)) BETWEEN 1 AND 120),
  location_en   TEXT NOT NULL DEFAULT '' CHECK (char_length(location_en) <= 120),
  location_ar   TEXT NOT NULL DEFAULT '' CHECK (char_length(location_ar) <= 120),
  kind          TEXT NOT NULL CHECK (kind IN ('mixed', 'residential', 'managed')),
  -- A photo: a path on the website (/img/...) or an uploaded picture's address
  image         TEXT NOT NULL DEFAULT '' CHECK (char_length(image) <= 500),
  -- Units per kind and how many are occupied, for the occupancy figures:
  -- [{ "kind": "villas" | "apartments" | "retail", "total": 159, "occupied": 71 }]
  mix           JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(mix) = 'array'),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- units

CREATE TABLE units (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
  code          TEXT NOT NULL CHECK (char_length(btrim(code)) BETWEEN 1 AND 40),
  type          TEXT NOT NULL CHECK (type IN ('apartment', 'villa', 'retail', 'fnb', 'clinic', 'sports', 'drivethru', 'office')),
  bedrooms      SMALLINT CHECK (bedrooms BETWEEN 0 AND 20),
  size_sqm      NUMERIC(9, 1) CHECK (size_sqm > 0),
  -- QAR; rent per month. Empty: not set (a unit for sale, or price on request)
  rent_monthly  INTEGER CHECK (rent_monthly >= 0),
  sale_price    BIGINT CHECK (sale_price >= 0),
  -- Leased, managed and sold follow the client linked to the unit once Clients is built
  status        TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'leased', 'reserved', 'managed', 'sold')),
  notes         TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Deleted units are kept (leases and payments will point at them)
  deleted_at    TIMESTAMPTZ,
  deleted_by    UUID REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX uq_units_code ON units (lower(code)) WHERE deleted_at IS NULL;
CREATE INDEX idx_units_project ON units (project_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_units_status ON units (status) WHERE deleted_at IS NULL;
CREATE TRIGGER units_set_updated_at BEFORE UPDATE ON units FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- website listings

-- A card on the Properties page and its property page (/property/<slug>). Prices are starting
-- prices in QAR; empty shows "Price on request".
CREATE TABLE listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The page's address; fixed once created (shared links and requests use it)
  slug            TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  is_visible      BOOLEAN NOT NULL DEFAULT false,
  is_exclusive    BOOLEAN NOT NULL DEFAULT false,
  -- Its viewing requests can then be matched to the project's units
  project_id      UUID REFERENCES projects(id) ON DELETE SET NULL,
  -- Order in "Recommended"
  sort_order      INTEGER NOT NULL DEFAULT 0,
  name_en         TEXT NOT NULL CHECK (char_length(btrim(name_en)) BETWEEN 1 AND 120),
  name_ar         TEXT NOT NULL CHECK (char_length(btrim(name_ar)) BETWEEN 1 AND 120),
  -- Second name, e.g. Regency Pearl 6
  sub_en          TEXT NOT NULL DEFAULT '' CHECK (char_length(sub_en) <= 120),
  sub_ar          TEXT NOT NULL DEFAULT '' CHECK (char_length(sub_ar) <= 120),
  area_en         TEXT NOT NULL DEFAULT '' CHECK (char_length(area_en) <= 120),
  area_ar         TEXT NOT NULL DEFAULT '' CHECK (char_length(area_ar) <= 120),
  description_en  TEXT NOT NULL DEFAULT '' CHECK (char_length(description_en) <= 4000),
  description_ar  TEXT NOT NULL DEFAULT '' CHECK (char_length(description_ar) <= 4000),
  -- Search filters: keys of the website's lists (locations, property types, amenities)
  location        TEXT NOT NULL CHECK (location ~ '^[a-z][a-z0-9]{1,29}$'),
  types           TEXT[] NOT NULL DEFAULT '{}',
  purposes        TEXT[] NOT NULL DEFAULT '{rent}' CHECK (purposes <@ ARRAY['rent', 'buy']::TEXT[] AND cardinality(purposes) > 0),
  amenities       TEXT[] NOT NULL DEFAULT '{}',
  rent_from       INTEGER CHECK (rent_from > 0),
  buy_from        BIGINT CHECK (buy_from > 0),
  price_note_en   TEXT NOT NULL DEFAULT '' CHECK (char_length(price_note_en) <= 120),
  price_note_ar   TEXT NOT NULL DEFAULT '' CHECK (char_length(price_note_ar) <= 120),
  beds_min        SMALLINT CHECK (beds_min BETWEEN 0 AND 20),
  beds_max        SMALLINT CHECK (beds_max BETWEEN 0 AND 20),
  units_count     INTEGER CHECK (units_count >= 0),
  -- "159 villas", "From 50 sqm" on the card
  unit_label_en   TEXT NOT NULL DEFAULT '' CHECK (char_length(unit_label_en) <= 60),
  unit_label_ar   TEXT NOT NULL DEFAULT '' CHECK (char_length(unit_label_ar) <= 60),
  size_en         TEXT NOT NULL DEFAULT '' CHECK (char_length(size_en) <= 60),
  size_ar         TEXT NOT NULL DEFAULT '' CHECK (char_length(size_ar) <= 60),
  -- Highlights with icons: [{ "icon": "bed", "en": "...", "ar": "..." }]
  features        JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(features) = 'array'),
  -- Photos in order, the first on the card: [{ "src": "...", "thumb": "..." }]; a path on the
  -- website (/img/...) or an uploaded picture's addresses
  photos          JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(photos) = 'array'),
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (beds_max IS NULL OR beds_min IS NULL OR beds_max >= beds_min)
);
CREATE INDEX idx_listings_visible ON listings (sort_order) WHERE is_visible;
CREATE INDEX idx_listings_project ON listings (project_id) WHERE project_id IS NOT NULL;
CREATE TRIGGER listings_set_updated_at BEFORE UPDATE ON listings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- requests -> listings

-- Viewing requests and enquiries point at their listing (slug and name stay as they were when sent)
ALTER TABLE property_requests ADD COLUMN listing_id UUID REFERENCES listings(id) ON DELETE SET NULL;
CREATE INDEX idx_property_requests_listing ON property_requests (listing_id, kind) WHERE listing_id IS NOT NULL;
