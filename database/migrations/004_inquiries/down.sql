-- Only for development: removes what 004_inquiries added (scheduled and closed requests go back to contacted / closed)
DROP INDEX IF EXISTS idx_property_requests_schedule;
ALTER TABLE property_requests DROP CONSTRAINT IF EXISTS property_requests_closed_check;
ALTER TABLE property_requests DROP CONSTRAINT IF EXISTS property_requests_scheduled_check;
ALTER TABLE property_requests DROP CONSTRAINT IF EXISTS property_requests_stage_check;
UPDATE property_requests SET stage = 'contacted' WHERE stage = 'scheduled';
UPDATE property_requests SET stage = 'won' WHERE stage = 'closed' AND outcome = 'deal';
ALTER TABLE property_requests ADD CONSTRAINT property_requests_stage_check
  CHECK (stage IN ('new', 'contacted', 'qualified', 'won', 'closed', 'spam'));
ALTER TABLE property_requests
  DROP COLUMN IF EXISTS schedule_note, DROP COLUMN IF EXISTS scheduled_with, DROP COLUMN IF EXISTS scheduled_time,
  DROP COLUMN IF EXISTS scheduled_slot, DROP COLUMN IF EXISTS scheduled_date, DROP COLUMN IF EXISTS closed_at,
  DROP COLUMN IF EXISTS outcome;
