-- Back to two paragraphs: the first, and the others joined into the second
UPDATE site_sections SET data = (data || jsonb_build_object(
  'p1', COALESCE(data#>'{paragraphs,0,text}', '{"en":"","ar":""}'::jsonb),
  'p2', jsonb_build_object(
    'en', COALESCE((SELECT string_agg(p->'text'->>'en', E'\n\n') FROM jsonb_array_elements(data->'paragraphs') WITH ORDINALITY AS r (p, n) WHERE n > 1), ''),
    'ar', COALESCE((SELECT string_agg(p->'text'->>'ar', E'\n\n') FROM jsonb_array_elements(data->'paragraphs') WITH ORDINALITY AS r (p, n) WHERE n > 1), '')
  )
)) - 'paragraphs'
WHERE key = 'about' AND data ? 'paragraphs';

UPDATE site_section_history SET data = (data || jsonb_build_object(
  'p1', COALESCE(data#>'{paragraphs,0,text}', '{"en":"","ar":""}'::jsonb),
  'p2', jsonb_build_object(
    'en', COALESCE((SELECT string_agg(p->'text'->>'en', E'\n\n') FROM jsonb_array_elements(data->'paragraphs') WITH ORDINALITY AS r (p, n) WHERE n > 1), ''),
    'ar', COALESCE((SELECT string_agg(p->'text'->>'ar', E'\n\n') FROM jsonb_array_elements(data->'paragraphs') WITH ORDINALITY AS r (p, n) WHERE n > 1), '')
  )
)) - 'paragraphs'
WHERE key = 'about' AND data ? 'paragraphs';
