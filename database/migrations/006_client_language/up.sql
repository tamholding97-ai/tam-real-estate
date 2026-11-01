-- Clients: the website language each account signed up in (replies and emails go in it). Accounts
-- from before take the language of their latest request.
ALTER TABLE members ADD COLUMN locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar'));
UPDATE members m SET locale = pr.locale
FROM (SELECT DISTINCT ON (member_id) member_id, locale FROM property_requests ORDER BY member_id, created_at DESC) pr
WHERE pr.member_id = m.id;
