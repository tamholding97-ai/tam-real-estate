-- Roles and permissions. Safe to run repeatedly: names are refreshed, but a role's permission set is
-- only filled in the first time, so changes made on the dashboard's Permissions page are kept.
-- super_admin always gets everything (and the Super Admin section, which no permission opens).
-- A project adds its own permissions in a later seed or migration (same INSERT … ON CONFLICT shape).

INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
  ('users.view',            'team',         'View admins',                              'عرض المسؤولين',                          900),
  ('users.create',          'team',         'Invite admins',                            'دعوة المسؤولين',                         910),
  ('users.addDirect',       'team',         'Add admins and set their passwords',       'إضافة المسؤولين وتعيين كلمات مرورهم',     920),
  ('users.edit',            'team',         'Change admin roles',                       'تغيير أدوار المسؤولين',                   930),
  ('users.suspend',         'team',         'Suspend admins',                           'إيقاف المسؤولين',                         940),
  ('roles.view',            'team',         'View roles',                               'عرض الأدوار',                             950),
  ('roles.manage',          'team',         'Manage roles and permissions',             'إدارة الأدوار والصلاحيات',                960),
  ('settings.view',         'settings',      'View settings',                            'عرض الإعدادات',                           800),
  ('settings.manage',       'settings',      'Change settings',                          'تغيير الإعدادات',                         810),
  ('errorLogs.view',        'system',        'View error logs',                          'عرض سجل الأخطاء',                         1100),
  ('auditLog.view',         'log',        'View the activity log',                       'عرض سجل النشاط',                       1000)
ON CONFLICT (key) DO UPDATE
  SET group_key = EXCLUDED.group_key, name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar, sort_order = EXCLUDED.sort_order;

INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
  ('members.view',          'clients',       'View app users',                           'عرض مستخدمي التطبيق',                     200),
  ('members.manage',        'clients',       'Edit, suspend and deactivate app users',   'تعديل مستخدمي التطبيق وإيقافهم',          210),
  ('notifications.send',    'notifications', 'Send notifications',                       'إرسال الإشعارات',                         1200),
  ('notifications.settings','notifications', 'Manage notification types',                'إدارة أنواع الإشعارات',                   1210),
  ('support.manage',        'content',       'Edit help, support and legal pages',       'تعديل صفحات المساعدة والدعم والشروط',     410)
ON CONFLICT (key) DO UPDATE
  SET group_key = EXCLUDED.group_key, name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar, sort_order = EXCLUDED.sort_order;

INSERT INTO roles (key, name_en, name_ar, description_en, description_ar, sort_order) VALUES
  ('super_admin', 'Super Admin', 'المسؤول العام', 'Full access to every module and setting.', 'صلاحية كاملة على جميع الوحدات والإعدادات.', 10),
  ('admin',       'Admin',       'مسؤول',         'Runs day-to-day operations.',             'يدير العمليات اليومية.',                   20)
ON CONFLICT (key) DO UPDATE
  SET name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar,
      description_en = EXCLUDED.description_en, description_ar = EXCLUDED.description_ar,
      sort_order = EXCLUDED.sort_order;

-- super_admin: always every permission
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, p.key FROM roles r CROSS JOIN permissions p
WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;

-- Other roles: defaults, only for roles that have no permissions yet
WITH defaults (role_key, permission_key) AS (
  VALUES
    ('admin', 'users.view'), ('admin', 'users.create'), ('admin', 'users.edit'), ('admin', 'users.suspend'),
    ('admin', 'roles.view'), ('admin', 'settings.view'), ('admin', 'errorLogs.view'),
    ('admin', 'members.view'), ('admin', 'members.manage'), ('admin', 'notifications.send'), ('admin', 'support.manage'),
    ('admin', 'auditLog.view')
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, d.permission_key
FROM defaults d
JOIN roles r ON r.key = d.role_key
WHERE NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id)
ON CONFLICT DO NOTHING;
