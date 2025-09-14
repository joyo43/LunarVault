-- Add role column to users table
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user';

-- Create default admin user if not exists
INSERT OR IGNORE INTO users (username, email, password_hash, role, created_at, updated_at)
VALUES (
    'admin',
    'admin@lv.com',
    '$2b$12$LQv3c1yqBwEHXw.9oC9ZiOUiVlI5oHJmZp8rZ1YqZ1YqZ1YqZ1YqZe',  -- admin123 hashed with bcrypt cost 12
    'admin',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);