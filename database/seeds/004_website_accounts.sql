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
