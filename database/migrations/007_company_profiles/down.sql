-- Only for development: removes what 007_company_profiles added (deleted documents come back hidden)
ALTER TABLE website_documents
  DROP COLUMN IF EXISTS updated_by, DROP COLUMN IF EXISTS deleted_at, DROP COLUMN IF EXISTS cover,
  DROP COLUMN IF EXISTS file_updated_at, DROP COLUMN IF EXISTS pages, DROP COLUMN IF EXISTS file_size,
  DROP COLUMN IF EXISTS file_type, DROP COLUMN IF EXISTS description_ar, DROP COLUMN IF EXISTS description_en,
  DROP COLUMN IF EXISTS short_ar, DROP COLUMN IF EXISTS short_en, DROP COLUMN IF EXISTS id;
