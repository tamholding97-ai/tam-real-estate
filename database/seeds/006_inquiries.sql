-- Inquiries: permissions (brief §4 defaults per role). Safe to run again: names are refreshed, but a
-- role only gets a permission's default the first time that permission is added (the Permissions page
-- wins after that).

WITH added AS (
  INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
    ('inquiries.view',   'inquiries', 'View inquiries and export them',                      'عرض الاستفسارات وتصديرها',                    150),
    ('inquiries.manage', 'inquiries', 'Answer inquiries: assign, book viewings, close, notes', 'متابعة الاستفسارات: الإسناد وحجز المعاينات والإغلاق والملاحظات', 160),
    ('inquiries.delete', 'inquiries', 'Delete inquiries',                                    'حذف الاستفسارات',                              170)
  ON CONFLICT (key) DO NOTHING
  RETURNING key
), defaults (role_key, permission_key) AS (
  VALUES
    ('super_admin', 'inquiries.view'), ('super_admin', 'inquiries.manage'), ('super_admin', 'inquiries.delete'),
    ('admin', 'inquiries.view'), ('admin', 'inquiries.manage'), ('admin', 'inquiries.delete'),
    ('employee', 'inquiries.view'), ('employee', 'inquiries.manage')
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, d.permission_key
FROM defaults d
JOIN added a ON a.key = d.permission_key
JOIN roles r ON r.key = d.role_key
ON CONFLICT DO NOTHING;

UPDATE permissions p SET group_key = v.group_key, name_en = v.name_en, name_ar = v.name_ar, sort_order = v.sort_order
FROM (VALUES
  ('inquiries.view',   'inquiries', 'View inquiries and export them',                        'عرض الاستفسارات وتصديرها',                                      150),
  ('inquiries.manage', 'inquiries', 'Answer inquiries: assign, book viewings, close, notes', 'متابعة الاستفسارات: الإسناد وحجز المعاينات والإغلاق والملاحظات', 160),
  ('inquiries.delete', 'inquiries', 'Delete inquiries',                                      'حذف الاستفسارات',                                                170)
) AS v (key, group_key, name_en, name_ar, sort_order)
WHERE p.key = v.key;

-- The super admin always has every permission
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, p.key FROM roles r CROSS JOIN permissions p
WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;
