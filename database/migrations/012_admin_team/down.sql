-- Only for development: removes what 012_admin_team added (removed admins become suspended)
UPDATE users SET status = 'suspended' WHERE status = 'removed';
ALTER TABLE users DROP CONSTRAINT users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'invited', 'suspended'));
ALTER TABLE users DROP COLUMN name_ar, DROP COLUMN title_en, DROP COLUMN title_ar, DROP COLUMN phone, DROP COLUMN created_by,
  DROP COLUMN removed_at, DROP COLUMN removed_email;
