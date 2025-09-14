-- Remove default admin user
DELETE FROM users WHERE username = 'admin' AND email = 'admin@lv.com';

-- Remove role column from users table
ALTER TABLE users DROP COLUMN role;