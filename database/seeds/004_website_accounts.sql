-- Website accounts: the base's "app users" permissions, named for TAM (runs after 001, so these names win)
UPDATE permissions SET name_en = 'View website accounts and their requests', name_ar = 'عرض حسابات الموقع وطلباتها'
WHERE key = 'members.view';
UPDATE permissions SET name_en = 'Unlock, reset password, disable website accounts', name_ar = 'فتح حسابات الموقع وتعيين كلمة المرور وإيقافها'
WHERE key = 'members.manage';

-- The Company Profile page's documents (files go in DOCUMENTS_DIR on the server). Only added when
-- missing: the dashboard edits them after that.
INSERT INTO website_documents (key, title_en, title_ar, file_name, sort_order) VALUES
  ('company-profile',          'Company Profile – TAM Real Estate', 'الملف التعريفي – تم العقارية', 'company-profile-tam-real-estate.pdf', 10),
  ('property-catalogue-2026',  'Property Catalogue 2026 (Trial)',   'كتالوج العقارات 2026 (تجريبي)', 'property-catalogue-2026.txt',        20)
ON CONFLICT (key) DO NOTHING;

-- Delete a website account (its requests stay, with the name). Default for Super Admin and Admin, only
-- the first time it is added (the Permissions page wins after that).
WITH added AS (
  INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
    ('members.delete', 'delete', 'Delete website accounts', 'حذف حسابات الموقع', 610)
  ON CONFLICT (key) DO NOTHING
  RETURNING key
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, a.key FROM added a JOIN roles r ON r.key IN ('super_admin', 'admin')
ON CONFLICT DO NOTHING;

-- The documents' texts from the website (only where the dashboard hasn't filled them yet)
UPDATE website_documents d SET short_en = v.short_en, short_ar = v.short_ar, description_en = v.desc_en, description_ar = v.desc_ar,
       title_en = v.title_en, title_ar = v.title_ar, cover = CASE WHEN d.cover = '' THEN v.cover ELSE d.cover END
FROM (VALUES
  ('company-profile', 'Company Profile – TAM Real Estate', 'الملف التعريفي – تم العقارية', 'Company Profile', 'الملف التعريفي',
   'Who we are, our vision and core values, our services and our flagship project, Al Wukair Walk.',
   'من نحن، ورؤيتنا وقيمنا، وخدماتنا، ومشروعنا الرئيسي الوكير ووك.', '/img/cover.webp'),
  ('property-catalogue-2026', 'Property Catalogue 2026 (Trial)', 'كتالوج العقارات 2026 (تجريبي)', 'Property Catalogue', 'كتالوج العقارات',
   'A trial version of our 2026 property catalogue.', 'نسخة تجريبية من كتالوج العقارات 2026.', '')
) AS v (key, title_en, title_ar, short_en, short_ar, desc_en, desc_ar, cover)
WHERE d.key = v.key AND d.description_en = '';
