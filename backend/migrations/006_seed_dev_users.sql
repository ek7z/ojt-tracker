-- Seed: Development users
-- Password for all accounts: Admin@1234

INSERT INTO users (email, password_hash, role) VALUES
('admin@ojt.local',      '$2y$12$S4gefkB4B.KCKYmR2gc9Au0/K7jTM0PvBBslGEV1MkOV1ztFW3Lge', 'admin'),
('supervisor@ojt.local', '$2y$12$S4gefkB4B.KCKYmR2gc9Au0/K7jTM0PvBBslGEV1MkOV1ztFW3Lge', 'supervisor'),
('intern@ojt.local',     '$2y$12$S4gefkB4B.KCKYmR2gc9Au0/K7jTM0PvBBslGEV1MkOV1ztFW3Lge', 'intern');

-- After inserting, create the intern profile + progress record:
INSERT INTO interns (user_id, first_name, last_name, school, course, required_hours, start_date, end_date)
SELECT id, 'Juan', 'Dela Cruz', 'Polytechnic University of the Philippines', 'BS Information Technology', 486, '2025-01-06', '2025-05-30'
FROM users WHERE email = 'intern@ojt.local';

INSERT INTO ojt_progress (intern_id, hours_rendered)
SELECT id, 0.00 FROM interns WHERE last_name = 'Dela Cruz';
