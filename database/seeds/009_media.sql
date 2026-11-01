-- The Saved Gallery: the website's own photos (website/public/img), with their sizes. Pictures uploaded in
-- the dashboard are added by the API. Only added to an empty gallery (a replaced photo doesn't come
-- back), with the prototype's names for them (words-dashboard.js ph.*).
INSERT INTO media (type, origin, src, urls, file_name, alt_en, alt_ar, logo, size_bytes, width, height, created_at)
SELECT 'photo', 'site', v.* FROM (VALUES
  ('/img/logo.webp', '{"large":"/img/logo.webp"}'::jsonb,'logo.webp', 'TAM Real Estate logo', 'شعار تم العقارية', 'light', 38102, 440, 252, now() - interval '70 days'),
  ('/img/logo-white.webp', '{"large":"/img/logo-white.webp"}'::jsonb,'logo-white.webp', 'TAM Real Estate logo, white', 'شعار تم العقارية باللون الأبيض', 'dark', 29810, 440, 252, now() - interval '69 days'),
  ('/img/saynd.webp', '{"large":"/img/saynd.webp"}'::jsonb,'saynd.webp', 'SayndTech logo', 'شعار سايند تك', 'light', 26890, 560, 194, now() - interval '68 days'),
  ('/img/promenade.webp', '{"large":"/img/promenade.webp","small":"/img/promenade_t.webp"}'::jsonb,'promenade.webp', 'Al Wukair Walk promenade', 'ممشى الوكير ووك', '', 457292, 2000, 1125, now() - interval '67 days'),
  ('/img/cafes.webp', '{"large":"/img/cafes.webp","small":"/img/cafes_t.webp"}'::jsonb,'cafes.webp', 'Cafés & dining', 'المقاهي والمطاعم', '', 260048, 2000, 1138, now() - interval '66 days'),
  ('/img/retail.webp', '{"large":"/img/retail.webp","small":"/img/retail_t.webp"}'::jsonb,'retail.webp', 'Retail, banking & exchange', 'التجزئة والبنوك والصرافة', '', 349000, 2000, 1138, now() - interval '65 days'),
  ('/img/family.webp', '{"large":"/img/family.webp","small":"/img/family_t.webp"}'::jsonb,'family.webp', 'Family play zone', 'منطقة ألعاب العائلة', '', 250034, 2000, 1090, now() - interval '64 days'),
  ('/img/wellness.webp', '{"large":"/img/wellness.webp","small":"/img/wellness_t.webp"}'::jsonb,'wellness.webp', 'Wellness & medical district', 'المنطقة الصحية والطبية', '', 306658, 2000, 1138, now() - interval '63 days'),
  ('/img/sports.webp', '{"large":"/img/sports.webp","small":"/img/sports_t.webp"}'::jsonb,'sports.webp', 'Sports courts', 'الملاعب الرياضية', '', 219052, 2000, 855, now() - interval '62 days'),
  ('/img/int1.webp', '{"large":"/img/int1.webp","small":"/img/int1_t.webp"}'::jsonb,'int1.webp', 'Living room', 'غرفة المعيشة', '', 82812, 2000, 1200, now() - interval '61 days'),
  ('/img/int2.webp', '{"large":"/img/int2.webp","small":"/img/int2_t.webp"}'::jsonb,'int2.webp', 'Dining room', 'غرفة الطعام', '', 39528, 1250, 817, now() - interval '60 days'),
  ('/img/living.webp', '{"large":"/img/living.webp","small":"/img/living_t.webp"}'::jsonb,'living.webp', 'Waterfront balcony', 'شرفة على الواجهة البحرية', '', 245606, 2400, 1350, now() - interval '59 days'),
  ('/img/crystal.webp', '{"large":"/img/crystal.webp","small":"/img/crystal_t.webp"}'::jsonb,'crystal.webp', 'Terrace with sea view', 'تراس بإطلالة بحرية', '', 123828, 1600, 1067, now() - interval '58 days'),
  ('/img/about.webp', '{"large":"/img/about.webp"}'::jsonb,'about.webp', 'Glass canopy boulevard', 'الشارع ذو المظلة الزجاجية', '', 510664, 2200, 1100, now() - interval '57 days'),
  ('/img/services.webp', '{"large":"/img/services.webp"}'::jsonb,'services.webp', 'Lusail skyline', 'أفق لوسيل', '', 169410, 2400, 1352, now() - interval '56 days'),
  ('/img/hero.webp', '{"large":"/img/hero.webp"}'::jsonb,'hero.webp', 'Lusail marina at sunset', 'مرسى لوسيل عند الغروب', '', 346708, 2528, 1686, now() - interval '55 days'),
  ('/img/cover.webp', '{"large":"/img/cover.webp","small":"/img/cover_t.webp"}'::jsonb,'cover.webp', 'Company profile cover', 'غلاف الملف التعريفي', '', 65684, 1800, 1012, now() - interval '54 days')
) AS v (src, urls, file_name, alt_en, alt_ar, logo, size_bytes, width, height, created_at)
WHERE NOT EXISTS (SELECT 1 FROM media);
