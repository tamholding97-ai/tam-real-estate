-- Company Profiles (the prototype's page): each document's short name, description, file details and
-- cover, edited in the dashboard. A deleted document is kept (hidden) so its download history keeps its name.

ALTER TABLE website_documents ADD COLUMN id UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE;
ALTER TABLE website_documents ADD COLUMN short_en TEXT NOT NULL DEFAULT '' CHECK (char_length(short_en) <= 40);
ALTER TABLE website_documents ADD COLUMN short_ar TEXT NOT NULL DEFAULT '' CHECK (char_length(short_ar) <= 40);
ALTER TABLE website_documents ADD COLUMN description_en TEXT NOT NULL DEFAULT '' CHECK (char_length(description_en) <= 300);
ALTER TABLE website_documents ADD COLUMN description_ar TEXT NOT NULL DEFAULT '' CHECK (char_length(description_ar) <= 300);
-- PDF, DOCX, DOC, TXT; size in bytes; pages for a PDF (0: not counted)
ALTER TABLE website_documents ADD COLUMN file_type TEXT NOT NULL DEFAULT '' CHECK (char_length(file_type) <= 10);
ALTER TABLE website_documents ADD COLUMN file_size BIGINT NOT NULL DEFAULT 0 CHECK (file_size >= 0);
ALTER TABLE website_documents ADD COLUMN pages INTEGER NOT NULL DEFAULT 0 CHECK (pages >= 0);
ALTER TABLE website_documents ADD COLUMN file_updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
-- An uploaded picture's address (or a website path, /img/...); empty: the file icon
ALTER TABLE website_documents ADD COLUMN cover TEXT NOT NULL DEFAULT '' CHECK (char_length(cover) <= 500);
ALTER TABLE website_documents ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE website_documents ADD COLUMN updated_by UUID REFERENCES users(id) ON DELETE SET NULL;
UPDATE website_documents SET file_type = upper(substring(file_name from '\.([A-Za-z0-9]+)$'));
