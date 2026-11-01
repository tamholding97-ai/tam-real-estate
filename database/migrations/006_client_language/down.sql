-- Only for development: removes what 006_client_language added
ALTER TABLE members DROP COLUMN IF EXISTS locale;
DELETE FROM role_permissions WHERE permission_key = 'members.delete';
DELETE FROM permissions WHERE key = 'members.delete';
