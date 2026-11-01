-- Website accounts: visitors who sign up on tam.com.qa (they are "members" in the base), the
-- viewing requests and enquiries they send, and the company-profile downloads (no account needed).

-- ---------------------------------------------------------------- members: website sign-up and lockout

-- website: signed up on tam.com.qa (the base had only mobile_app and admin)
ALTER TABLE members DROP CONSTRAINT members_source_check;
ALTER TABLE members ADD CONSTRAINT members_source_check CHECK (source IN ('website', 'mobile_app', 'admin'));
ALTER TABLE members ALTER COLUMN source SET DEFAULT 'website';

-- "I agree to be contacted by TAM" at sign-up (required on the website)
ALTER TABLE members ADD COLUMN contact_consent_at TIMESTAMPTZ;

-- 8 wrong passwords in a row lock sign-in for 10 minutes; a right password or "Unlock" in the dashboard clears it
ALTER TABLE members ADD COLUMN failed_logins INTEGER NOT NULL DEFAULT 0 CHECK (failed_logins >= 0);
ALTER TABLE members ADD COLUMN locked_until TIMESTAMPTZ;
CREATE INDEX idx_members_locked ON members (locked_until) WHERE locked_until IS NOT NULL;

-- Website sessions (an httpOnly cookie) live in member_sessions with device_name 'Website'
-- and no rotation; app sessions keep rotating refresh tokens.

-- ---------------------------------------------------------------- viewing requests and enquiries

CREATE TABLE property_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- A short readable reference for calls and emails (VR-000123 / EN-000123)
  ref_no          BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  member_id       UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  kind            TEXT NOT NULL CHECK (kind IN ('viewing', 'enquiry')),
  -- The property as the website names it. Becomes a link to the properties table when the
  -- Properties module is added (property_id), keeping these as they were when sent.
  property_slug   TEXT NOT NULL CHECK (property_slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  property_name   TEXT NOT NULL CHECK (char_length(btrim(property_name)) BETWEEN 1 AND 200),
  -- Viewing only: the day (today or later when sent) and part of the day
  preferred_date  DATE,
  time_slot       TEXT CHECK (time_slot IN ('morning', 'afternoon', 'evening')),
  -- Optional on a viewing, required on an enquiry
  message         TEXT CHECK (char_length(message) <= 2000),
  -- Lead stage in the dashboard (Inquiries & leads)
  stage           TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'qualified', 'won', 'closed', 'spam')),
  assigned_to     UUID REFERENCES users(id) ON DELETE SET NULL,
  first_reply_at  TIMESTAMPTZ,
  locale          TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  ip              INET,
  email_sent      BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (kind <> 'viewing' OR (preferred_date IS NOT NULL AND time_slot IS NOT NULL)),
  CHECK (kind <> 'enquiry' OR (message IS NOT NULL AND char_length(btrim(message)) > 0 AND preferred_date IS NULL AND time_slot IS NULL))
);
CREATE INDEX idx_property_requests_member ON property_requests (member_id, created_at DESC);
CREATE INDEX idx_property_requests_stage ON property_requests (stage, created_at DESC);
CREATE INDEX idx_property_requests_kind ON property_requests (kind, created_at DESC);
CREATE INDEX idx_property_requests_property ON property_requests (property_slug);
CREATE INDEX idx_property_requests_assigned ON property_requests (assigned_to) WHERE assigned_to IS NOT NULL;
CREATE TRIGGER property_requests_set_updated_at BEFORE UPDATE ON property_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- downloadable documents

-- The files on the Company Profile page. The file sits in the private documents folder
-- (DOCUMENTS_DIR); it is only reachable through the download form.
CREATE TABLE website_documents (
  key         TEXT PRIMARY KEY CHECK (key ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  title_en    TEXT NOT NULL,
  title_ar    TEXT NOT NULL,
  file_name   TEXT NOT NULL CHECK (file_name ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$' AND file_name !~ '\.\.'),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER website_documents_set_updated_at BEFORE UPDATE ON website_documents FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Everyone who downloaded one: name, email and phone are required (no account needed)
CREATE TABLE document_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_key  TEXT NOT NULL REFERENCES website_documents(key) ON DELETE RESTRICT,
  member_id     UUID REFERENCES members(id) ON DELETE SET NULL,
  name          TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
  email         TEXT NOT NULL CHECK (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  phone         TEXT NOT NULL CHECK (regexp_replace(phone, '[^0-9+]', '', 'g') ~ '^\+?[0-9]{7,15}$'),
  locale        TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ar')),
  ip            INET,
  email_sent    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_document_requests_created ON document_requests (created_at DESC);
CREATE INDEX idx_document_requests_document ON document_requests (document_key, created_at DESC);
CREATE INDEX idx_document_requests_email ON document_requests (lower(email));
