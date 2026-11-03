-- Deleting a request (Inquiries) keeps it in the database: it is marked deleted (when, by whom) and hidden.
-- The table becomes property_requests_all; property_requests is a view of the requests not deleted, so
-- every query, insert and update keeps working on it (a simple view: PostgreSQL writes through to the
-- table, with its defaults and triggers). A later migration that changes the table's columns alters
-- property_requests_all and then re-creates the view.

ALTER TABLE property_requests RENAME TO property_requests_all;
ALTER TABLE property_requests_all ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE property_requests_all ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX idx_property_requests_deleted ON property_requests_all (deleted_at) WHERE deleted_at IS NOT NULL;

CREATE VIEW property_requests AS
  SELECT * FROM property_requests_all WHERE deleted_at IS NULL;
