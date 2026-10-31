-- Roles of this project besides Super Admin and Admin (their permissions are set on the Permissions page).
INSERT INTO roles (key, name_en, name_ar, sort_order) VALUES
  ('employee', 'Employee', 'Employee', 30),
  ('editor', 'Editor', 'Editor', 40),
  ('client', 'Client', 'Client', 50)
ON CONFLICT (key) DO NOTHING;
