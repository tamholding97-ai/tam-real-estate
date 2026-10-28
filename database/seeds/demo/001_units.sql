-- Sample units (from the dashboard prototype) until TAM sends the full unit list. Never in production.
INSERT INTO units (project_id, code, type, bedrooms, size_sqm, rent_monthly, sale_price, status)
SELECT p.id, v.code, v.type, v.beds, v.size, v.rent, v.sale, v.status
FROM (VALUES
  ('VB26', 'VB26-1204',    'apartment', 2,    115, 11500, NULL::BIGINT, 'leased'),
  ('WW',   'WW-R-07/08',   'fnb',       NULL, 100, 32000, NULL,         'leased'),
  ('LSL',  'LSL-V03',      'villa',     5,    420, 24000, NULL,         'managed'),
  ('WW',   'WW-R-15/18',   'retail',    NULL, 200, 52000, NULL,         'leased'),
  ('VB26', 'VB26-1801/02', 'apartment', 3,    290, NULL,  4100000,      'sold'),
  ('WW',   'WW-V-034',     'villa',     5,    465, 26000, NULL,         'leased'),
  ('WW',   'WW-R-22',      'clinic',    NULL, 50,  16500, NULL,         'reserved'),
  ('VB26', 'VB26-0807',    'apartment', 1,    78,  8200,  NULL,         'leased'),
  ('VB26', 'VB26-PH2',     'apartment', 4,    410, NULL,  6800000,      'sold'),
  ('WW',   'WW-R-03',      'retail',    NULL, 50,  18000, NULL,         'leased'),
  ('WW',   'WW-A-18',      'apartment', 2,    120, 9800,  NULL,         'leased'),
  ('WW',   'WW-S-02',      'sports',    NULL, 600, 38000, NULL,         'leased'),
  ('VB26', 'VB26-1510',    'apartment', 2,    118, 12000, NULL,         'reserved'),
  ('WW',   'WW-DT-01',     'drivethru', NULL, 180, 45000, NULL,         'available'),
  ('WW',   'WW-R-11',      'retail',    NULL, 50,  17000, NULL,         'available'),
  ('WW',   'WW-R-12',      'retail',    NULL, 50,  17000, NULL,         'available'),
  ('WW',   'WW-V-061',     'villa',     6,    520, 29000, NULL,         'available'),
  ('WW',   'WW-A-41',      'apartment', 3,    165, 12500, NULL,         'available'),
  ('VB26', 'VB26-2203',    'apartment', 3,    182, 16500, NULL,         'available'),
  ('VB26', 'VB26-0912',    'apartment', 1,    81,  8500,  NULL,         'available'),
  ('LSL',  'LSL-A07',      'apartment', 2,    130, 10500, NULL,         'available')
) AS v (project, code, type, beds, size, rent, sale, status)
JOIN projects p ON p.code = v.project
WHERE NOT EXISTS (SELECT 1 FROM units u WHERE lower(u.code) = lower(v.code) AND u.deleted_at IS NULL);
