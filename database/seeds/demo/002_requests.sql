-- Sample website accounts, viewing requests, enquiries and downloads (from the dashboard prototype), so
-- the Overview and Inquiries have something to show. Dates are relative to today. Never in production.
-- Loaded once: skipped when the first sample account already exists.

DO $$
DECLARE
  me UUID := (SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.key = 'super_admin' ORDER BY u.created_at LIMIT 1);
BEGIN
  IF EXISTS (SELECT 1 FROM members WHERE email = 'daniel.weber@example.com') THEN RETURN; END IF;

  -- Accounts: name, email, phone, days since sign-up
  INSERT INTO members (name, email, phone, source, contact_consent_at, created_at, last_login_at)
  SELECT v.name, v.email, v.phone, 'website', now() - v.days * interval '1 day', now() - v.days * interval '1 day',
         now() - (v.days * 0.4) * interval '1 day'
  FROM (VALUES
    ('Daniel Weber',        'daniel.weber@example.com',     '+974 3325 6672', 58),
    ('ريم الخاطر',           'reem.alkhater@example.com',    '+974 5530 2219', 51),
    ('Hassan El-Sayed',     'hassan.elsayed@example.com',   '+974 6602 7734', 44),
    ('Grace Mensah',        'grace.mensah@example.com',     '+974 7005 3398', 39),
    ('سعد الدوسري',          'saad.aldosari@example.com',    '+974 5591 6627', 33),
    ('Mona Khalil',         'mona.khalil@example.com',      '+974 3346 8851', 27),
    ('Bilal Qureshi',       'bilal.qureshi@example.com',    '+974 7730 2264', 21),
    ('نور الأنصاري',         'noor.alansari@example.com',    '+974 5014 7790', 17),
    ('Marco Bianchi',       'marco.bianchi@example.com',    '+974 3367 2210', 12),
    ('لولوة الكواري',        'lulwa.alkuwari@example.com',   '+974 5546 7781', 9),
    ('Sophie Laurent',      'sophie.laurent@example.com',   '+974 3392 4471', 6),
    ('عبدالله المرزوقي',     'a.almarzouqi@example.com',     '+974 5528 0094', 4),
    ('Kwame Asante',        'kwame.asante@example.com',     '+974 7015 8862', 2),
    ('Reem Al-Shammari',    'reem.alshammari@example.com',  '+974 6618 3350', 0.3)
  ) AS v (name, email, phone, days);

  -- Requests: account, listing, kind, days since sent, stage, booked viewing (days ahead, slot, time), outcome
  INSERT INTO property_requests (member_id, kind, property_slug, property_name, listing_id, preferred_date, time_slot, message,
                                 stage, assigned_to, first_reply_at, scheduled_date, scheduled_slot, scheduled_time, scheduled_with,
                                 outcome, closed_at, locale, ip, created_at)
  SELECT m.id, v.kind, l.slug, l.name_en, l.id,
         CASE WHEN v.kind = 'viewing' THEN (now() - v.days * interval '1 day')::date + 2 END,
         CASE WHEN v.kind = 'viewing' THEN COALESCE(v.slot, 'morning') END,
         CASE WHEN v.kind = 'enquiry' THEN 'Is it still available, and what is the price for a 12-month lease?' END,
         v.stage, CASE WHEN v.stage <> 'new' THEN me END,
         CASE WHEN v.stage <> 'new' THEN now() - (v.days - 0.2) * interval '1 day' END,
         CASE WHEN v.stage = 'scheduled' THEN current_date + v.ahead END,
         CASE WHEN v.stage = 'scheduled' THEN v.slot END,
         CASE WHEN v.stage = 'scheduled' THEN v.at::time END,
         CASE WHEN v.stage = 'scheduled' THEN me END,
         v.outcome, CASE WHEN v.stage = 'closed' THEN now() - (v.days - 1) * interval '1 day' END,
         CASE WHEN m.name ~ '[ء-ي]' THEN 'ar' ELSE 'en' END, '192.0.2.1', now() - v.days * interval '1 day'
  FROM (VALUES
    ('daniel.weber@example.com',    'ww-villas', 'viewing', 28.5, 'closed',    NULL::int, NULL, NULL, 'deal'),
    ('reem.alkhater@example.com',   'vb26',      'enquiry', 27.2, 'closed',    NULL, NULL, NULL, 'answered'),
    ('hassan.elsayed@example.com',  'ww-retail', 'enquiry', 25.4, 'closed',    NULL, NULL, NULL, 'notint'),
    ('grace.mensah@example.com',    'ww-apts',   'viewing', 23.1, 'closed',    NULL, 'evening', NULL, 'done'),
    ('saad.aldosari@example.com',   'ww-villas', 'viewing', 21.6, 'closed',    NULL, 'morning', NULL, 'noresp'),
    ('daniel.weber@example.com',    'ww-retail', 'enquiry', 19.3, 'contacted', NULL, NULL, NULL, NULL),
    ('mona.khalil@example.com',     'vb26',      'viewing', 17.8, 'closed',    NULL, 'afternoon', NULL, 'cancel'),
    ('bilal.qureshi@example.com',   'ww-apts',   'enquiry', 16.2, 'contacted', NULL, NULL, NULL, NULL),
    ('noor.alansari@example.com',   'ww-villas', 'viewing', 14.5, 'scheduled', 2, 'afternoon', '16:00', NULL),
    ('marco.bianchi@example.com',   'ww-apts',   'viewing', 12.9, 'scheduled', 1, 'evening', '17:30', NULL),
    ('hassan.elsayed@example.com',  'vb26',      'viewing', 11.4, 'scheduled', 3, 'morning', '10:00', NULL),
    ('lulwa.alkuwari@example.com',  'ww-villas', 'viewing', 10.1, 'scheduled', 5, 'morning', '09:30', NULL),
    ('grace.mensah@example.com',    'ww-retail', 'viewing', 9.6,  'scheduled', 6, 'afternoon', '13:00', NULL),
    ('sophie.laurent@example.com',  'vb26',      'enquiry', 8.3,  'contacted', NULL, NULL, NULL, NULL),
    ('saad.aldosari@example.com',   'ww-villas', 'viewing', 7.4,  'scheduled', 8, 'evening', '16:30', NULL),
    ('a.almarzouqi@example.com',    'ww-apts',   'viewing', 6.5,  'scheduled', 10, 'morning', '11:00', NULL),
    ('mona.khalil@example.com',     'ww-retail', 'enquiry', 5.2,  'contacted', NULL, NULL, NULL, NULL),
    ('bilal.qureshi@example.com',   'ww-retail', 'viewing', 4.9,  'scheduled', 12, 'afternoon', '14:00', NULL),
    ('kwame.asante@example.com',    'ww-villas', 'enquiry', 3.6,  'contacted', NULL, NULL, NULL, NULL),
    ('noor.alansari@example.com',   'vb26',      'enquiry', 2.3,  'new',       NULL, NULL, NULL, NULL),
    ('marco.bianchi@example.com',   'ww-villas', 'viewing', 1.4,  'new',       NULL, 'morning', NULL, NULL),
    ('reem.alshammari@example.com', 'ww-apts',   'viewing', 0.6,  'new',       NULL, 'evening', NULL, NULL),
    ('sophie.laurent@example.com',  'ww-retail', 'enquiry', 0.25, 'new',       NULL, NULL, NULL, NULL)
  ) AS v (email, slug, kind, days, stage, ahead, slot, at, outcome)
  JOIN members m ON m.email = v.email
  JOIN listings l ON l.slug = v.slug;

  -- Company Profile downloads: name, email, phone, document, days ago
  INSERT INTO document_requests (document_key, member_id, name, email, phone, ip, created_at)
  SELECT v.doc, m.id, v.name, v.email, v.phone, '192.0.2.1', now() - v.days * interval '1 day'
  FROM (VALUES
    ('company-profile',         'Daniel Weber',   'daniel.weber@example.com',   '+974 3325 6672', 26.0),
    ('property-catalogue-2026', 'Grace Mensah',   'grace.mensah@example.com',   '+974 7005 3398', 20.5),
    ('company-profile',         'Omar Haddad',    'omar.haddad@example.com',    '+974 5512 4410', 15.2),
    ('company-profile',         'Mona Khalil',    'mona.khalil@example.com',    '+974 3346 8851', 11.7),
    ('property-catalogue-2026', 'Lina Farouk',    'lina.farouk@example.com',    '+974 6631 2287', 7.3),
    ('company-profile',         'Sophie Laurent', 'sophie.laurent@example.com', '+974 3392 4471', 3.1),
    ('property-catalogue-2026', 'Kwame Asante',   'kwame.asante@example.com',   '+974 7015 8862', 1.2)
  ) AS v (doc, name, email, phone, days)
  LEFT JOIN members m ON m.email = v.email;
END $$;
