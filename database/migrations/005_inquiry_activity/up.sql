-- Inquiries: the team's notes on a request and its history (received, assigned, contacted, booked,
-- closed, reopened, note added). Both go when the request is deleted.

CREATE TABLE inquiry_notes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id  UUID NOT NULL REFERENCES property_requests(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  body        TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inquiry_notes_request ON inquiry_notes (request_id, created_at);

CREATE TABLE inquiry_history (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id  UUID NOT NULL REFERENCES property_requests(id) ON DELETE CASCADE,
  -- Empty: the visitor (received) or the system
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  type        TEXT NOT NULL CHECK (type IN ('received', 'assigned', 'unassigned', 'contacted', 'scheduled', 'closed', 'reopened', 'note')),
  -- assigned: { who, whoName } · scheduled: { date, slot, time } · closed: { outcome }
  data        JSONB NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(data) = 'object'),
  at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_inquiry_history_request ON inquiry_history (request_id, at);

-- Every request starts its history when the website sends it
CREATE FUNCTION inquiry_received() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO inquiry_history (request_id, type, at) VALUES (NEW.id, 'received', NEW.created_at);
  RETURN NEW;
END $$;
CREATE TRIGGER property_requests_received AFTER INSERT ON property_requests FOR EACH ROW EXECUTE FUNCTION inquiry_received();

INSERT INTO inquiry_history (request_id, type, at) SELECT id, 'received', created_at FROM property_requests;
