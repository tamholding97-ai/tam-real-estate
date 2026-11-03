-- Back to one table: requests marked deleted are removed (as a delete did before this migration)
DROP VIEW IF EXISTS property_requests;
DELETE FROM property_requests_all WHERE deleted_at IS NOT NULL;
DROP INDEX IF EXISTS idx_property_requests_deleted;
ALTER TABLE property_requests_all DROP COLUMN IF EXISTS deleted_by;
ALTER TABLE property_requests_all DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE property_requests_all RENAME TO property_requests;
