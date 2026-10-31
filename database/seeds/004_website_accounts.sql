-- Website accounts: the base's "app users" permissions, named for TAM (runs after 001, so these names win)
UPDATE permissions SET name_en = 'View website accounts and their requests', name_ar = 'عرض حسابات الموقع وطلباتها'
WHERE key = 'members.view';
UPDATE permissions SET name_en = 'Unlock, reset password, disable website accounts', name_ar = 'فتح حسابات الموقع وتعيين كلمة المرور وإيقافها'
WHERE key = 'members.manage';

-- The Company Profile page's documents (files go in DOCUMENTS_DIR on the server)
INSERT INTO website_documents (key, title_en, title_ar, file_name, sort_order) VALUES
  ('company-profile',          'Company Profile',          'الملف التعريفي للشركة', 'company-profile-tam-real-estate.pdf', 10),
  ('property-catalogue-2026',  'Property Catalogue 2026',  'دليل العقارات 2026',    'property-catalogue-2026.txt',        20)
ON CONFLICT (key) DO UPDATE
  SET title_en = EXCLUDED.title_en, title_ar = EXCLUDED.title_ar, sort_order = EXCLUDED.sort_order;

-- Delete a website account (its requests stay, with the name). Default for Super Admin and Admin, only
-- the first time it is added (the Permissions page wins after that).
WITH added AS (
  INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
    ('members.delete', 'members', 'Delete website accounts', 'حذف حسابات الموقع', 85)
  ON CONFLICT (key) DO NOTHING
  RETURNING key
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, a.key FROM added a JOIN roles r ON r.key IN ('super_admin', 'admin')
ON CONFLICT DO NOTHING;
