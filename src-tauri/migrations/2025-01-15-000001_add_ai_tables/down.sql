-- Drop triggers
DROP TRIGGER IF EXISTS update_smart_albums_updated_at;
DROP TRIGGER IF EXISTS update_people_updated_at;

-- Drop indexes
DROP INDEX IF EXISTS idx_ai_processing_queue_photo_id;
DROP INDEX IF EXISTS idx_ai_processing_queue_priority;
DROP INDEX IF EXISTS idx_ai_processing_queue_status;
DROP INDEX IF EXISTS idx_smart_album_photos_photo_id;
DROP INDEX IF EXISTS idx_smart_album_photos_album_id;
DROP INDEX IF EXISTS idx_smart_albums_query_type;
DROP INDEX IF EXISTS idx_smart_albums_user_id;
DROP INDEX IF EXISTS idx_faces_person_id;
DROP INDEX IF EXISTS idx_people_name;

-- Drop tables
DROP TABLE IF EXISTS ai_processing_queue;
DROP TABLE IF EXISTS smart_album_photos;
DROP TABLE IF EXISTS smart_albums;

-- Remove columns added to existing tables
ALTER TABLE photo_embeddings DROP COLUMN model_version;
ALTER TABLE faces DROP COLUMN model_version;
ALTER TABLE faces DROP COLUMN person_id;
ALTER TABLE objects DROP COLUMN model_version;

-- Drop people table
DROP TABLE IF EXISTS people;
