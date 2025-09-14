-- Drop the ai_models table and its associated indexes and triggers
DROP TRIGGER IF EXISTS update_ai_models_updated_at;
DROP INDEX IF EXISTS idx_ai_models_loaded;
DROP INDEX IF EXISTS idx_ai_models_type;
DROP INDEX IF EXISTS idx_ai_models_name;
DROP TABLE IF EXISTS ai_models;