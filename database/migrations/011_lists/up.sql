-- Drop-down lists (the prototype's Drop-down Lists page): the choices people pick from on the website and in
-- the dashboard. Each choice keeps a fixed code (saved in the records) and an English and an Arabic label;
-- a choice turned off is no longer offered, and records that use it keep it. The Dashboard API checks codes
-- against these lists, so the fixed sets in the request columns become a format check.

CREATE TABLE list_items (
  list        TEXT NOT NULL CHECK (list IN ('ptype', 'loc', 'amen', 'slot', 'interest', 'cat', 'sector', 'partner', 'album', 'outcome')),
  code        TEXT NOT NULL CHECK (code ~ '^[a-z][a-z0-9]{1,29}$'),
  label_en    TEXT NOT NULL CHECK (char_length(btrim(label_en)) BETWEEN 1 AND 60),
  label_ar    TEXT NOT NULL CHECK (char_length(btrim(label_ar)) BETWEEN 1 AND 60),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  updated_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (list, code)
);
CREATE INDEX idx_list_items_order ON list_items (list, sort_order);

ALTER TABLE property_requests DROP CONSTRAINT property_requests_time_slot_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_time_slot_check CHECK (time_slot ~ '^[a-z][a-z0-9]{1,29}$');
ALTER TABLE property_requests DROP CONSTRAINT property_requests_scheduled_slot_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_scheduled_slot_check CHECK (scheduled_slot ~ '^[a-z][a-z0-9]{1,29}$');
ALTER TABLE property_requests DROP CONSTRAINT property_requests_outcome_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_outcome_check CHECK (outcome ~ '^[a-z][a-z0-9]{1,29}$');
