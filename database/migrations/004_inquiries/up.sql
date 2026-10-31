-- Inquiries (the prototype's workflow): each viewing request and enquiry goes new → contacted →
-- scheduled → closed. A scheduled one has a booked viewing (day, part of the day, a time, with whom);
-- a closed one has an outcome. The Overview and the Inquiries page read these.

-- The base's lead stages become the prototype's four
ALTER TABLE property_requests DROP CONSTRAINT IF EXISTS property_requests_stage_check;
ALTER TABLE property_requests ADD COLUMN outcome TEXT
  CHECK (outcome IN ('done', 'deal', 'answered', 'notint', 'noresp', 'cancel'));
ALTER TABLE property_requests ADD COLUMN closed_at TIMESTAMPTZ;
UPDATE property_requests SET stage = 'contacted' WHERE stage = 'qualified';
UPDATE property_requests SET outcome = 'deal', closed_at = updated_at WHERE stage = 'won';
UPDATE property_requests SET outcome = 'notint', closed_at = updated_at WHERE stage = 'spam';
UPDATE property_requests SET outcome = 'done', closed_at = updated_at WHERE stage = 'closed';
UPDATE property_requests SET stage = 'closed' WHERE stage IN ('won', 'spam');
ALTER TABLE property_requests ADD CONSTRAINT property_requests_stage_check
  CHECK (stage IN ('new', 'contacted', 'scheduled', 'closed'));

-- The booked viewing (the visitor's preferred day stays in preferred_date / time_slot)
ALTER TABLE property_requests ADD COLUMN scheduled_date DATE;
ALTER TABLE property_requests ADD COLUMN scheduled_slot TEXT CHECK (scheduled_slot IN ('morning', 'afternoon', 'evening'));
-- Optional exact time within the slot
ALTER TABLE property_requests ADD COLUMN scheduled_time TIME;
ALTER TABLE property_requests ADD COLUMN scheduled_with UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE property_requests ADD COLUMN schedule_note TEXT NOT NULL DEFAULT '' CHECK (char_length(schedule_note) <= 500);

ALTER TABLE property_requests ADD CONSTRAINT property_requests_scheduled_check
  CHECK (stage <> 'scheduled' OR (scheduled_date IS NOT NULL AND scheduled_slot IS NOT NULL));
ALTER TABLE property_requests ADD CONSTRAINT property_requests_closed_check
  CHECK (stage <> 'closed' OR (outcome IS NOT NULL AND closed_at IS NOT NULL));

CREATE INDEX idx_property_requests_schedule ON property_requests (scheduled_date) WHERE stage = 'scheduled';
