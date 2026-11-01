-- TAM's roles besides Super Admin and Admin (brief §2 and §4). Safe to run again: names are
-- refreshed; a role's permissions are only filled the first time (the Permissions page wins after that).
-- The TAM modules (properties, clients, payments, leads, website content, chat, statistics) add their
-- permissions as they are built, with the brief's defaults per role.

INSERT INTO roles (key, name_en, name_ar, description_en, description_ar, sort_order) VALUES
  ('employee', 'Employee', 'موظف',  'Works their own clients, answers leads, viewing requests and client chats.', 'يتابع عملاءه ويرد على العملاء المحتملين وطلبات المعاينة والمحادثات.', 30),
  ('editor',   'Editor',   'محرر',  'Edits and publishes the website content; sees visitor statistics.',          'يحرر محتوى الموقع وينشره ويطّلع على إحصاءات الزوار.',                 40),
  ('client',   'Client',   'عميل',  'Tenant, owner, buyer or investor: the client portal only.',                   'مستأجر أو مالك أو مشترٍ أو مستثمر: بوابة العملاء فقط.',                50)
ON CONFLICT (key) DO UPDATE
  SET name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar,
      description_en = EXCLUDED.description_en, description_ar = EXCLUDED.description_ar,
      sort_order = EXCLUDED.sort_order;

-- Defaults for the permissions that exist so far (only for roles that have none yet).
-- Client: none here; the client portal brings its own 3 permissions.
WITH defaults (role_key, permission_key) AS (
  VALUES
    ('employee', 'members.view')
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, d.permission_key
FROM defaults d
JOIN roles r ON r.key = d.role_key
WHERE NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id)
ON CONFLICT DO NOTHING;
