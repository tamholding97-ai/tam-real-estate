-- Only for development: removes what 002_website_accounts added
DROP TABLE IF EXISTS document_requests, website_documents, property_requests;

DROP INDEX IF EXISTS idx_members_locked;
ALTER TABLE members DROP COLUMN IF EXISTS locked_until;
ALTER TABLE members DROP COLUMN IF EXISTS failed_logins;
ALTER TABLE members DROP COLUMN IF EXISTS contact_consent_at;

UPDATE members SET source = 'mobile_app' WHERE source = 'website';
ALTER TABLE members ALTER COLUMN source SET DEFAULT 'mobile_app';
ALTER TABLE members DROP CONSTRAINT members_source_check;
ALTER TABLE members ADD CONSTRAINT members_source_check CHECK (source IN ('mobile_app', 'admin'));
