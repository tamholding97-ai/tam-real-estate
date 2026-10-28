-- Only for development: removes what 003_properties added
DROP INDEX IF EXISTS idx_property_requests_listing;
ALTER TABLE property_requests DROP COLUMN IF EXISTS listing_id;
DROP TABLE IF EXISTS listings, units, projects;
DELETE FROM role_permissions WHERE permission_key IN ('properties.view', 'properties.manage', 'website.content');
DELETE FROM permissions WHERE key IN ('properties.view', 'properties.manage', 'website.content');
