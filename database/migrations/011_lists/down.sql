-- Only for development: removes what 011_lists added (the fixed sets come back)
DROP TABLE IF EXISTS list_items;
ALTER TABLE property_requests DROP CONSTRAINT property_requests_time_slot_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_time_slot_check CHECK (time_slot IN ('morning', 'afternoon', 'evening'));
ALTER TABLE property_requests DROP CONSTRAINT property_requests_scheduled_slot_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_scheduled_slot_check CHECK (scheduled_slot IN ('morning', 'afternoon', 'evening'));
ALTER TABLE property_requests DROP CONSTRAINT property_requests_outcome_check;
ALTER TABLE property_requests ADD CONSTRAINT property_requests_outcome_check CHECK (outcome IN ('done', 'deal', 'answered', 'notint', 'noresp', 'cancel'));
