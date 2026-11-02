-- The prototype's permission areas that weren't permissions yet: exporting (every CSV download) and the
-- drop-down lists. The first time, each goes to the roles that could already do it (export: anyone who
-- sees inquiries, clients or admins; lists: who changes settings). After that the Permissions page wins.

INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
  ('data.export',  'export', 'Export lists as CSV files',      'تصدير القوائم كملفات CSV',      500),
  ('lists.manage', 'lists',  'Edit the drop-down lists',       'تعديل القوائم المنسدلة',         700)
ON CONFLICT (key) DO UPDATE
  SET group_key = EXCLUDED.group_key, name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar, sort_order = EXCLUDED.sort_order;

INSERT INTO role_permissions (role_id, permission_key)
SELECT DISTINCT rp.role_id, 'data.export' FROM role_permissions rp
WHERE rp.permission_key IN ('inquiries.view', 'members.view', 'users.view', 'auditLog.view')
  AND NOT EXISTS (SELECT 1 FROM role_permissions WHERE permission_key = 'data.export')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_key)
SELECT DISTINCT rp.role_id, 'lists.manage' FROM role_permissions rp
WHERE rp.permission_key = 'settings.manage'
  AND NOT EXISTS (SELECT 1 FROM role_permissions WHERE permission_key = 'lists.manage')
ON CONFLICT DO NOTHING;

-- super_admin: always every permission
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, p.key FROM roles r CROSS JOIN permissions p WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;

-- Added before the areas existed (004_website_accounts only adds it once): its area
UPDATE permissions SET group_key = 'delete', sort_order = 610 WHERE key = 'members.delete';
