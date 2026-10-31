-- The sample requests' history and a few team notes (002_requests made them already past "new").
-- Never in production. Loaded once per request: skipped when it already has more than "received".

INSERT INTO inquiry_history (request_id, user_id, type, data, at)
SELECT pr.id, pr.assigned_to, v.type, v.data, v.at
FROM property_requests pr
CROSS JOIN LATERAL (VALUES
  ('contacted', '{}'::jsonb, pr.first_reply_at),
  ('assigned', jsonb_build_object('who', pr.assigned_to, 'whoName', (SELECT name FROM users WHERE id = pr.assigned_to)), pr.first_reply_at),
  ('scheduled', jsonb_build_object('date', pr.scheduled_date, 'slot', pr.scheduled_slot, 'time', to_char(pr.scheduled_time, 'HH24:MI')),
               pr.first_reply_at + interval '3 hours'),
  ('closed', jsonb_build_object('outcome', pr.outcome), pr.closed_at)
) AS v (type, data, at)
WHERE pr.ip = '192.0.2.1' AND pr.stage <> 'new' AND v.at IS NOT NULL
  AND (v.type <> 'scheduled' OR pr.scheduled_date IS NOT NULL)
  AND (v.type <> 'closed' OR pr.stage = 'closed')
  AND NOT EXISTS (SELECT 1 FROM inquiry_history h WHERE h.request_id = pr.id AND h.type <> 'received');

INSERT INTO inquiry_notes (request_id, user_id, body, created_at)
SELECT pr.id, pr.assigned_to, v.body, pr.first_reply_at + interval '1 hour'
FROM property_requests pr
JOIN (VALUES
  ('VR-', 'scheduled', 'Asked for a corner unit with a garden view. Bring the floor plans.'),
  ('EN-', 'contacted', 'Sent the price list on WhatsApp; follow up next week.')
) AS v (prefix, stage, body) ON pr.stage = v.stage AND (pr.kind = 'viewing') = (v.prefix = 'VR-')
WHERE pr.ip = '192.0.2.1'
  AND NOT EXISTS (SELECT 1 FROM inquiry_notes n WHERE n.request_id = pr.id);
