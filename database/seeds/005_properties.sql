-- Properties: permissions (brief §4 defaults per role), TAM's three projects and the website's
-- listings from the 16th draft. Safe to run again: permission names are refreshed, but a role only
-- gets a permission's default the first time that permission is added (the Permissions page wins after
-- that), and projects and listings are only added when missing (the dashboard edits them).

WITH added AS (
  INSERT INTO permissions (key, group_key, name_en, name_ar, sort_order) VALUES
    ('properties.view',   'properties', 'View properties & units',           'عرض العقارات والوحدات',        300),
    ('properties.manage', 'properties', 'Add and edit units, change availability', 'إضافة الوحدات وتعديلها وتغيير حالتها', 310),
    ('website.content',   'content',    'Edit & publish website content and the Saved Gallery',    'تحرير محتوى الموقع والمعرض المحفوظ ونشره',      400)
  ON CONFLICT (key) DO NOTHING
  RETURNING key
), defaults (role_key, permission_key) AS (
  VALUES
    ('super_admin', 'properties.view'), ('super_admin', 'properties.manage'), ('super_admin', 'website.content'),
    ('admin', 'properties.view'), ('admin', 'properties.manage'), ('admin', 'website.content'),
    ('employee', 'properties.view'),
    ('editor', 'website.content')
)
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, d.permission_key
FROM defaults d
JOIN added a ON a.key = d.permission_key
JOIN roles r ON r.key = d.role_key
ON CONFLICT DO NOTHING;

UPDATE permissions p SET group_key = v.group_key, name_en = v.name_en, name_ar = v.name_ar, sort_order = v.sort_order
FROM (VALUES
  ('properties.view',   'properties', 'View properties & units',                 'عرض العقارات والوحدات',                300),
  ('properties.manage', 'properties', 'Add and edit units, change availability', 'إضافة الوحدات وتعديلها وتغيير حالتها', 310),
  ('website.content',   'content',    'Edit & publish website content and the Saved Gallery',          'تحرير محتوى الموقع والمعرض المحفوظ ونشره',              400)
) AS v (key, group_key, name_en, name_ar, sort_order)
WHERE p.key = v.key;

-- The super admin always has every permission
INSERT INTO role_permissions (role_id, permission_key)
SELECT r.id, p.key FROM roles r CROSS JOIN permissions p
WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------- projects (unit counts from the prototype until TAM's unit list)

INSERT INTO projects (code, name_en, name_ar, location_en, location_ar, kind, image, mix, sort_order) VALUES
  ('WW',   'Al Wukair Walk',             'الوكير ووك',           'Al Wukair, Qatar',           'الوكير، قطر',            'mixed',       '/img/promenade.webp',
   '[{"kind":"villas","total":159,"occupied":71},{"kind":"apartments","total":64,"occupied":38},{"kind":"retail","total":48,"occupied":23}]', 10),
  ('VB26', 'Viva Bahriya 26',            'فيفا بحرية 26',        'Regency Pearl 6, The Pearl', 'ريجنسي بيرل 6، اللؤلؤة', 'residential', '/img/int1.webp',
   '[{"kind":"apartments","total":276,"occupied":231}]', 20),
  ('LSL',  'Managed Portfolio · Lusail', 'محفظة الإدارة · لوسيل', 'Lusail, Qatar',              'لوسيل، قطر',             'managed',     '/img/about.webp',
   '[{"kind":"villas","total":12,"occupied":11},{"kind":"apartments","total":6,"occupied":5}]', 30)
ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------- website listings (the draft's listingsData)

INSERT INTO listings (slug, is_visible, is_exclusive, project_id, sort_order, name_en, name_ar, sub_en, sub_ar, area_en, area_ar,
  description_en, description_ar, location, types, purposes, amenities, rent_from, buy_from, price_note_en, price_note_ar,
  beds_min, beds_max, units_count, unit_label_en, unit_label_ar, size_en, size_ar, features, photos) VALUES
  ('ww-villas',
   true,
   true,
   (SELECT id FROM projects WHERE code = 'WW'),
   10,
   'Al Wukair Walk Villas',
   'فلل الوكير ووك',
   '',
   '',
   'Al Wukair, Al Wakra',
   'الوكير، الوكرة',
   'Spacious 5 and 6 bedroom villas in Al Wukair Walk, an integrated community in Doha South that TAM Real Estate manages and markets exclusively. Shops, cafés, healthcare and sports facilities are on your doorstep, with a private club for residents.',
   'فلل واسعة من 5 و6 غرف نوم في الوكير ووك، المجتمع المتكامل جنوب الدوحة الذي تديره وتسوّق له حصريًا شركة تم العقارية. المتاجر والمقاهي والرعاية الصحية والمرافق الرياضية على بُعد خطوات، مع نادٍ خاص للسكان.',
   'wakra',
   ARRAY['villa', 'compound']::TEXT[],
   ARRAY['rent', 'buy']::TEXT[],
   ARRAY['pool', 'gym', 'parking', 'security', 'play', 'sports', 'retail']::TEXT[],
   20000,
   3200000,
   '',
   '',
   5,
   6,
   159,
   '159 villas',
   '159 فيلا',
   '',
   '',
   '[{"icon":"bed","en":"5 and 6 bedroom villas","ar":"فلل من 5 و6 غرف نوم"},{"icon":"wave","en":"Private club with swimming pool, indoor and outdoor gyms, a library and a children''s cinema room","ar":"نادٍ خاص يضم مسبحًا وصالات رياضية داخلية وخارجية ومكتبة وقاعة سينما للأطفال"},{"icon":"ball","en":"Football, basketball, tennis and padel courts, plus golf and karting","ar":"ملاعب لكرة القدم وكرة السلة والتنس والبادل، إلى جانب الغولف والكارتينغ"},{"icon":"bag","en":"Shops, cafés, restaurants, pharmacies and clinics within the community","ar":"متاجر ومقاهٍ ومطاعم وصيدليات وعيادات داخل المجتمع"},{"icon":"car","en":"Free resident app for transport and delivery, golf carts and electric scooters","ar":"تطبيق مجاني للسكان للتنقل والتوصيل، وعربات غولف وسكوترات كهربائية"},{"icon":"shield","en":"24/7 security and full internet coverage","ar":"أمن على مدار الساعة وتغطية كاملة بالإنترنت"}]'::jsonb,
   '[{"src":"/img/promenade.webp","thumb":"/img/promenade_t.webp"},{"src":"/img/family.webp","thumb":"/img/family_t.webp"},{"src":"/img/sports.webp","thumb":"/img/sports_t.webp"},{"src":"/img/wellness.webp","thumb":"/img/wellness_t.webp"},{"src":"/img/cafes.webp","thumb":"/img/cafes_t.webp"}]'::jsonb),
  ('ww-apts',
   true,
   true,
   (SELECT id FROM projects WHERE code = 'WW'),
   20,
   'Al Wukair Walk Apartments',
   'شقق الوكير ووك',
   '',
   '',
   'Al Wukair, Al Wakra',
   'الوكير، الوكرة',
   'Apartments within Al Wukair Walk, sharing the community''s full set of facilities: shopping and dining, healthcare, banking, sports and a private residents'' club.',
   'شقق داخل الوكير ووك تتمتع بجميع مرافق المجتمع: التسوق والمطاعم والرعاية الصحية والخدمات المصرفية والرياضة ونادٍ خاص للسكان.',
   'wakra',
   ARRAY['apartment']::TEXT[],
   ARRAY['rent', 'buy']::TEXT[],
   ARRAY['pool', 'gym', 'parking', 'security', 'play', 'sports', 'retail']::TEXT[],
   7500,
   950000,
   '',
   '',
   NULL,
   NULL,
   64,
   '64 apartments',
   '64 شقة',
   '',
   '',
   '[{"icon":"bldg","en":"64 apartments within the community","ar":"64 شقة داخل المجتمع"},{"icon":"wave","en":"Private club with swimming pool, gyms, a library and a children''s cinema room","ar":"نادٍ خاص يضم مسبحًا وصالات رياضية ومكتبة وقاعة سينما للأطفال"},{"icon":"bag","en":"Shops, cafés, restaurants, healthcare and banking on site","ar":"متاجر ومقاهٍ ومطاعم ورعاية صحية وخدمات مصرفية في الموقع"},{"icon":"ball","en":"Sports courts for football, basketball, tennis and padel","ar":"ملاعب لكرة القدم وكرة السلة والتنس والبادل"},{"icon":"car","en":"Free resident app for transport and delivery","ar":"تطبيق مجاني للسكان للتنقل والتوصيل"},{"icon":"shield","en":"24/7 security and full internet coverage","ar":"أمن على مدار الساعة وتغطية كاملة بالإنترنت"}]'::jsonb,
   '[{"src":"/img/cafes.webp","thumb":"/img/cafes_t.webp"},{"src":"/img/wellness.webp","thumb":"/img/wellness_t.webp"},{"src":"/img/family.webp","thumb":"/img/family_t.webp"},{"src":"/img/sports.webp","thumb":"/img/sports_t.webp"},{"src":"/img/promenade.webp","thumb":"/img/promenade_t.webp"}]'::jsonb),
  ('ww-retail',
   true,
   true,
   (SELECT id FROM projects WHERE code = 'WW'),
   30,
   'Al Wukair Walk Retail & F&B Units',
   'وحدات التجزئة والمطاعم في الوكير ووك',
   '',
   '',
   'Al Wukair, Al Wakra',
   'الوكير، الوكرة',
   'Shop units on Al Wukair Walk''s commercial promenade, suited to cafés, restaurants and retail brands. Standard units are 50 sqm and can be combined into larger spaces, serving a community of 159 villas and 64 apartments.',
   'محلات على الممشى التجاري في الوكير ووك، مناسبة للمقاهي والمطاعم والعلامات التجارية. مساحة الوحدة القياسية 50 م² ويمكن دمج الوحدات لمساحات أكبر، لخدمة مجتمع يضم 159 فيلا و64 شقة.',
   'wakra',
   ARRAY['commercial']::TEXT[],
   ARRAY['rent']::TEXT[],
   ARRAY['parking', 'security']::TEXT[],
   22000,
   NULL,
   'per standard 50 sqm unit',
   'للوحدة القياسية 50 م²',
   NULL,
   NULL,
   NULL,
   '',
   '',
   'From 50 sqm',
   'من 50 م²',
   '[{"icon":"ruler","en":"Standard units of 50 sqm, combinable into 100 sqm, 200 sqm or larger","ar":"وحدات قياسية بمساحة 50 م² يمكن دمجها إلى 100 م² أو 200 م² أو أكثر"},{"icon":"height","en":"5.5 m ground-floor clear height","ar":"ارتفاع صافٍ للطابق الأرضي 5.5 م"},{"icon":"layers","en":"Mezzanine level available","ar":"طابق ميزانين متاح"},{"icon":"fan","en":"Outdoor cooled seating area","ar":"منطقة جلوس خارجية مكيّفة"},{"icon":"users","en":"Serves a community of 159 villas and 64 apartments","ar":"تخدم مجتمعًا يضم 159 فيلا و64 شقة"}]'::jsonb,
   '[{"src":"/img/retail.webp","thumb":"/img/retail_t.webp"},{"src":"/img/cafes.webp","thumb":"/img/cafes_t.webp"},{"src":"/img/promenade.webp","thumb":"/img/promenade_t.webp"},{"src":"/img/wellness.webp","thumb":"/img/wellness_t.webp"}]'::jsonb),
  ('vb26',
   true,
   false,
   (SELECT id FROM projects WHERE code = 'VB26'),
   40,
   'Viva Bahriya 26',
   'فيفا بحرية 26',
   'Regency Pearl 6',
   'ريجنسي بيرل 6',
   'The Pearl, Doha',
   'اللؤلؤة، الدوحة',
   'Residential units at Viva Bahriya 26 (Regency Pearl 6) on The Pearl, available to rent or buy through TAM Real Estate. Contact our team for current availability.',
   'وحدات سكنية في فيفا بحرية 26 (ريجنسي بيرل 6) في اللؤلؤة، متاحة للإيجار أو الشراء عبر تم العقارية. تواصل مع فريقنا لمعرفة الوحدات المتاحة حاليًا.',
   'doha',
   ARRAY['apartment']::TEXT[],
   ARRAY['rent', 'buy']::TEXT[],
   ARRAY[]::TEXT[],
   9000,
   1250000,
   '',
   '',
   NULL,
   NULL,
   276,
   '276 units',
   '276 وحدة',
   '',
   '',
   '[{"icon":"bldg","en":"276 residential units","ar":"276 وحدة سكنية"},{"icon":"pin","en":"Located on The Pearl","ar":"في جزيرة اللؤلؤة"},{"icon":"key","en":"Lettings and sales managed by TAM Real Estate","ar":"تتولى تم العقارية إدارة التأجير والبيع"},{"icon":"phone","en":"Contact us for current availability","ar":"تواصل معنا لمعرفة الوحدات المتاحة"}]'::jsonb,
   '[{"src":"/img/int1.webp","thumb":"/img/int1_t.webp"},{"src":"/img/int2.webp","thumb":"/img/int2_t.webp"}]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- Requests sent before listings were in the database
UPDATE property_requests pr SET listing_id = l.id FROM listings l WHERE pr.listing_id IS NULL AND l.slug = pr.property_slug;
