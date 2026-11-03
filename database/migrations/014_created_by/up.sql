-- Who added a role, a Company Profile document and a drop-down list choice (the other dashboard records
-- already have created_by / updated_by). Admins, clients and requests take their last change from the
-- activity log and the request history instead. Existing rows get their creator from the activity log
-- where it has one.

ALTER TABLE roles ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE website_documents ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE list_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;

UPDATE roles r SET created_by = a.user_id
FROM (SELECT DISTINCT ON (entity_id) entity_id, user_id FROM audit_log WHERE action = 'role.create' ORDER BY entity_id, at) a
WHERE a.entity_id = r.id::text;

UPDATE website_documents d SET created_by = a.user_id
FROM (SELECT DISTINCT ON (entity_id) entity_id, user_id FROM audit_log WHERE action = 'document.create' ORDER BY entity_id, at) a
WHERE a.entity_id = d.id::text;
