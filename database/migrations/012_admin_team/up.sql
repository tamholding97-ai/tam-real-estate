-- Admin team (the prototype's Admin Team page): an admin's name in Arabic, job title in both languages and
-- phone, who added them, and removing an admin. A removed admin is kept (hidden) so the activity log and
-- the requests' history keep their name; their address is freed for a new account.

ALTER TABLE users ADD COLUMN name_ar TEXT NOT NULL DEFAULT '' CHECK (char_length(name_ar) <= 100);
ALTER TABLE users ADD COLUMN title_en TEXT NOT NULL DEFAULT '' CHECK (char_length(title_en) <= 80);
ALTER TABLE users ADD COLUMN title_ar TEXT NOT NULL DEFAULT '' CHECK (char_length(title_ar) <= 80);
ALTER TABLE users ADD COLUMN phone TEXT NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30);
ALTER TABLE users ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
-- Removed: the email they had (their row's email becomes a placeholder that can't sign in)
ALTER TABLE users ADD COLUMN removed_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN removed_email TEXT;

ALTER TABLE users DROP CONSTRAINT users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'invited', 'suspended', 'removed'));
