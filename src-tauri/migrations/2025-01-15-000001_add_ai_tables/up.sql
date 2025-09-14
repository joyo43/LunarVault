-- Add people table for face recognition
CREATE TABLE people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    representative_face_id INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (representative_face_id) REFERENCES faces (id) ON DELETE SET NULL
);

-- Add person_id to faces table to link faces to people
ALTER TABLE faces ADD COLUMN person_id INTEGER REFERENCES people (id) ON DELETE SET NULL;

-- Add model_version to track which AI model was used
ALTER TABLE objects ADD COLUMN model_version TEXT DEFAULT 'yolov8n';
ALTER TABLE faces ADD COLUMN model_version TEXT DEFAULT 'retinaface';
ALTER TABLE photo_embeddings ADD COLUMN model_version TEXT DEFAULT 'clip-vit-base-patch32';

-- Create smart_albums table for AI-generated albums
CREATE TABLE smart_albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    query_type TEXT NOT NULL, -- 'object', 'person', 'semantic'
    query_params TEXT NOT NULL, -- JSON string with query parameters
    auto_update BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create smart_album_photos junction table
CREATE TABLE smart_album_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    smart_album_id INTEGER NOT NULL,
    photo_id INTEGER NOT NULL,
    added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (smart_album_id) REFERENCES smart_albums (id) ON DELETE CASCADE,
    FOREIGN KEY (photo_id) REFERENCES photos (id) ON DELETE CASCADE,
    UNIQUE(smart_album_id, photo_id)
);

-- Create ai_processing_queue table for background processing
CREATE TABLE ai_processing_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    photo_id INTEGER NOT NULL,
    processing_type TEXT NOT NULL, -- 'full', 'objects', 'faces', 'embeddings'
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    priority INTEGER NOT NULL DEFAULT 5, -- 1-10, lower is higher priority
    attempts INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    FOREIGN KEY (photo_id) REFERENCES photos (id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_people_name ON people (name);
CREATE INDEX idx_faces_person_id ON faces (person_id);
CREATE INDEX idx_smart_albums_user_id ON smart_albums (user_id);
CREATE INDEX idx_smart_albums_query_type ON smart_albums (query_type);
CREATE INDEX idx_smart_album_photos_album_id ON smart_album_photos (smart_album_id);
CREATE INDEX idx_smart_album_photos_photo_id ON smart_album_photos (photo_id);
CREATE INDEX idx_ai_processing_queue_status ON ai_processing_queue (status);
CREATE INDEX idx_ai_processing_queue_priority ON ai_processing_queue (priority, created_at);
CREATE INDEX idx_ai_processing_queue_photo_id ON ai_processing_queue (photo_id);

-- Create triggers for updated_at timestamps
CREATE TRIGGER update_people_updated_at
    AFTER UPDATE ON people
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE people SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER update_smart_albums_updated_at
    AFTER UPDATE ON smart_albums
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE smart_albums SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
