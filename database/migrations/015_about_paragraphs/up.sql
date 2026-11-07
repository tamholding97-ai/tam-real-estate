-- About the Group's text: from two fixed paragraphs (p1, p2) to a list the admin adds to. Saved versions
-- are converted too. p1 and p2 stay in the current data until the section is next saved, so the website
-- keeps its text while a deploy is building.

UPDATE site_sections SET data = data || jsonb_build_object('paragraphs', COALESCE((
    SELECT jsonb_agg(jsonb_build_object('text', v.p) ORDER BY v.n)
    FROM (VALUES (1, data->'p1'), (2, data->'p2')) AS v (n, p)
    WHERE btrim(COALESCE(v.p->>'en', '')) <> '' OR btrim(COALESCE(v.p->>'ar', '')) <> ''
  ), '[]'::jsonb))
WHERE key = 'about' AND NOT data ? 'paragraphs';

UPDATE site_section_history SET data = data || jsonb_build_object('paragraphs', COALESCE((
    SELECT jsonb_agg(jsonb_build_object('text', v.p) ORDER BY v.n)
    FROM (VALUES (1, data->'p1'), (2, data->'p2')) AS v (n, p)
    WHERE btrim(COALESCE(v.p->>'en', '')) <> '' OR btrim(COALESCE(v.p->>'ar', '')) <> ''
  ), '[]'::jsonb))
WHERE key = 'about' AND NOT data ? 'paragraphs';
