-- Drop triggers
DROP TRIGGER IF EXISTS update_users_updated_at;
DROP TRIGGER IF EXISTS update_photos_updated_at;

-- Drop indexes
DROP INDEX IF EXISTS idx_photos_user_id;
DROP INDEX IF EXISTS idx_photos_file_hash;
DROP INDEX IF EXISTS idx_photos_created_at;
DROP INDEX IF EXISTS idx_objects_photo_id;
DROP INDEX IF EXISTS idx_objects_label;
DROP INDEX IF EXISTS idx_faces_photo_id;
DROP INDEX IF EXISTS idx_photo_embeddings_photo_id;

-- Drop tables in reverse order (due to foreign key constraints)
DROP TABLE IF EXISTS photo_embeddings;
DROP TABLE IF EXISTS faces;
DROP TABLE IF EXISTS objects;
DROP TABLE IF EXISTS photos;
DROP TABLE IF EXISTS users;