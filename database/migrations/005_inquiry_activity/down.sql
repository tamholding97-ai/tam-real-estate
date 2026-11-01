-- Only for development: removes what 005_inquiry_activity added
DROP TRIGGER IF EXISTS property_requests_received ON property_requests;
DROP FUNCTION IF EXISTS inquiry_received();
DROP TABLE IF EXISTS inquiry_history, inquiry_notes;
DELETE FROM role_permissions WHERE permission_key IN ('inquiries.view', 'inquiries.manage', 'inquiries.delete');
DELETE FROM permissions WHERE key IN ('inquiries.view', 'inquiries.manage', 'inquiries.delete');
