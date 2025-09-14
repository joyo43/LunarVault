-- Create ai_models table to store information about loaded AI models
CREATE TABLE ai_models (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE, -- 'yolov8n', 'retinaface', 'clip-vit-base-patch32'
    model_type TEXT NOT NULL, -- 'object_detection', 'face_detection', 'embedding'
    file_path TEXT NOT NULL,
    file_hash TEXT NOT NULL,
    version TEXT NOT NULL,
    input_size TEXT, -- JSON string with input dimensions
    output_classes TEXT, -- JSON string with class names for object detection
    is_loaded BOOLEAN NOT NULL DEFAULT FALSE,
    load_time_ms INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_ai_models_name ON ai_models (name);
CREATE INDEX idx_ai_models_type ON ai_models (model_type);
CREATE INDEX idx_ai_models_loaded ON ai_models (is_loaded);

-- Create trigger for updated_at timestamp
CREATE TRIGGER update_ai_models_updated_at
    AFTER UPDATE ON ai_models
    FOR EACH ROW
    WHEN NEW.updated_at = OLD.updated_at
BEGIN
    UPDATE ai_models SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Insert default AI models
INSERT INTO ai_models (name, model_type, file_path, file_hash, version, input_size, output_classes) VALUES
('yolov8n', 'object_detection', 'models/yolov8n.onnx', '', '8.0.0', '{"width": 640, "height": 640, "channels": 3}', '["person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat", "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket", "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple", "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse", "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier", "toothbrush"]'),
('retinaface', 'face_detection', 'models/retinaface.onnx', '', '1.0.0', '{"width": 640, "height": 640, "channels": 3}', '[]'),
('clip-vit-base-patch32', 'embedding', 'models/clip-vit-base-patch32.onnx', '', '1.0.0', '{"width": 224, "height": 224, "channels": 3}', '[]');