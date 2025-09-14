# AI Context for LunarVault

## Overview
This document provides comprehensive context about the AI implementation in LunarVault, a privacy-first photo management platform. All AI processing happens locally using ONNX Runtime to ensure user privacy and data security.

## Current AI Implementation Status

### ✅ Completed
- Database schema for AI-related tables (detected_objects, faces, people, image_embeddings)
- Basic project structure with AI module placeholders
- ONNX Runtime integration setup in Rust backend
- Database models for AI entities (Person, DetectedObject, PhotoEmbedding, etc.)

### 🚧 In Progress
- AI module structure and ONNX Runtime integration
- Model loading and session management
- Background processing queue for AI tasks

### 📋 Planned Features

#### Phase 1: Core AI Features
1. **Object Detection** (YOLOv8)
   - Detect and classify objects in photos
   - Store results in `detected_objects` table
   - Enable search by detected objects

2. **Face Detection & Recognition** (RetinaFace + ArcFace)
   - Detect faces in photos
   - Generate face embeddings for recognition
   - Group similar faces into person clusters
   - Unknown faces management

3. **Semantic Search** (CLIP)
   - Generate image embeddings for natural language search
   - "Find photos of dogs playing in the park"
   - Vector similarity search implementation

#### Phase 2: Advanced AI Features
- Smart album creation based on AI analysis
- Automatic photo tagging and categorization
- Duplicate detection using perceptual hashing
- Photo quality assessment and enhancement suggestions

## Technical Architecture

### AI Models Used

#### 1. YOLOv8 (Object Detection)
- **Purpose**: Detect and classify objects in images
- **Input**: RGB images (640x640 recommended)
- **Output**: Bounding boxes, class labels, confidence scores
- **Model File**: `yolov8n.onnx` (nano version for speed)
- **Classes**: 80 COCO dataset classes (person, car, dog, etc.)

#### 2. RetinaFace (Face Detection)
- **Purpose**: Detect faces and facial landmarks
- **Input**: RGB images (various sizes)
- **Output**: Face bounding boxes, landmarks, confidence scores
- **Model File**: `retinaface_resnet50.onnx`
- **Features**: High accuracy, handles multiple faces

#### 3. ArcFace (Face Recognition)
- **Purpose**: Generate face embeddings for recognition
- **Input**: Aligned face crops (112x112)
- **Output**: 512-dimensional face embeddings
- **Model File**: `arcface_resnet100.onnx`
- **Use Case**: Face clustering and person identification

#### 4. CLIP (Semantic Understanding)
- **Purpose**: Generate image embeddings for text-based search
- **Input**: RGB images (224x224) and text queries
- **Output**: 512-dimensional embeddings
- **Model Files**: `clip_visual.onnx`, `clip_textual.onnx`
- **Capability**: Natural language image search

### Database Schema

#### Core Tables
```sql
-- People detected in photos
CREATE TABLE people (
    id INTEGER PRIMARY KEY,
    name TEXT,
    face_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Detected objects in photos
CREATE TABLE detected_objects (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    class_name TEXT NOT NULL,
    confidence REAL NOT NULL,
    bbox_x REAL NOT NULL,
    bbox_y REAL NOT NULL,
    bbox_width REAL NOT NULL,
    bbox_height REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos (id)
);

-- Face embeddings for recognition
CREATE TABLE faces (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    person_id INTEGER,
    embedding BLOB NOT NULL,
    bbox_x REAL NOT NULL,
    bbox_y REAL NOT NULL,
    bbox_width REAL NOT NULL,
    bbox_height REAL NOT NULL,
    confidence REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos (id),
    FOREIGN KEY (person_id) REFERENCES people (id)
);

-- Image embeddings for semantic search
CREATE TABLE photo_embeddings (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL UNIQUE,
    embedding BLOB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos (id)
);

-- AI processing tasks queue
CREATE TABLE ai_model_processing_tasks (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    task_type TEXT NOT NULL, -- 'object_detection', 'face_detection', 'embedding_generation'
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos (id)
);
```

### Rust Implementation Structure

```
src-tauri/src/
├── ai/
│   ├── mod.rs                 # AI module exports
│   ├── models/
│   │   ├── mod.rs
│   │   ├── yolo.rs           # YOLOv8 implementation
│   │   ├── retinaface.rs     # Face detection
│   │   ├── arcface.rs        # Face recognition
│   │   └── clip.rs           # Semantic search
│   ├── preprocessing/
│   │   ├── mod.rs
│   │   ├── image.rs          # Image preprocessing utilities
│   │   └── face_align.rs     # Face alignment for recognition
│   ├── queue/
│   │   ├── mod.rs
│   │   ├── processor.rs      # Background task processor
│   │   └── scheduler.rs      # Task scheduling
│   └── utils/
│       ├── mod.rs
│       ├── embedding.rs      # Embedding utilities
│       └── similarity.rs     # Vector similarity search
├── api/
│   ├── ai.rs                 # AI-related API endpoints
│   └── search.rs             # Enhanced with AI search
└── database/
    └── ai_models.rs          # AI-related database models
```

### Frontend AI Components

```
src/components/
├── ai/
│   ├── AISearch.tsx          # Natural language search interface
│   ├── FaceClusters.tsx      # Face clustering and management
│   ├── PersonCard.tsx        # Individual person management
│   ├── ObjectTags.tsx        # Display detected objects
│   └── UnknownFacesModal.tsx # Manage unidentified faces
├── search/
│   ├── SmartFilters.tsx      # AI-powered search filters
│   └── SemanticSearch.tsx    # CLIP-based search
└── settings/
    └── AISettings.tsx        # AI processing preferences
```

## API Endpoints

### AI Processing
- `POST /api/ai/process-photo/{id}` - Trigger AI processing for a photo
- `GET /api/ai/processing-status/{id}` - Check processing status
- `POST /api/ai/process-batch` - Process multiple photos

### Search & Discovery
- `GET /api/search/semantic?query={text}` - Natural language search
- `GET /api/search/objects?class={object}` - Search by detected objects
- `GET /api/search/faces?person_id={id}` - Find photos of a person

### Face Management
- `GET /api/faces/unknown` - Get unidentified faces
- `POST /api/faces/assign` - Assign face to person
- `POST /api/people/create` - Create new person
- `GET /api/people/{id}/photos` - Get photos of a person

### Smart Albums
- `POST /api/albums/smart/create` - Create AI-powered smart album
- `GET /api/albums/smart/suggestions` - Get album suggestions

## Performance Considerations

### Model Optimization
- Use quantized ONNX models for faster inference
- Implement model caching and session reuse
- Batch processing for multiple images
- GPU acceleration when available (CUDA/DirectML)

### Background Processing
- Queue-based AI processing to avoid blocking UI
- Configurable processing priorities
- Progress tracking and status updates
- Error handling and retry mechanisms

### Memory Management
- Efficient image loading and preprocessing
- Embedding storage optimization (quantization)
- Model memory footprint monitoring
- Garbage collection for large tensors

## Privacy & Security

### Local Processing
- All AI models run locally using ONNX Runtime
- No data sent to external AI services
- Face embeddings stored locally in SQLite
- User has full control over AI processing

### Data Protection
- Face embeddings are anonymized numerical vectors
- Option to disable AI features entirely
- Secure storage of biometric data
- GDPR compliance for face recognition

## Configuration

### AI Settings
```toml
[ai]
enabled = true
models_path = "./models"
processing_threads = 4
batch_size = 8

[ai.object_detection]
enabled = true
model = "yolov8n.onnx"
confidence_threshold = 0.5

[ai.face_detection]
enabled = true
model = "retinaface_resnet50.onnx"
confidence_threshold = 0.8

[ai.face_recognition]
enabled = true
model = "arcface_resnet100.onnx"
similarity_threshold = 0.6

[ai.semantic_search]
enabled = true
visual_model = "clip_visual.onnx"
textual_model = "clip_textual.onnx"
```

## Development Roadmap

### Immediate Next Steps
1. Set up ONNX Runtime integration in Rust
2. Download and integrate required ONNX models
3. Implement basic object detection pipeline
4. Create AI processing queue system
5. Build frontend AI search components

### Future Enhancements
- Custom model training for specific use cases
- Advanced photo enhancement using AI
- Automatic photo organization and curation
- Integration with external AI services (optional)
- Mobile AI processing optimization

## Testing Strategy

### Unit Tests
- Model loading and inference
- Image preprocessing functions
- Embedding generation and similarity
- Database operations for AI data

### Integration Tests
- End-to-end AI processing pipeline
- API endpoint functionality
- Background queue processing
- Frontend AI component interactions

### Performance Tests
- Model inference benchmarks
- Memory usage monitoring
- Batch processing efficiency
- Search query performance

## Troubleshooting

### Common Issues
- ONNX model loading failures
- Memory allocation errors
- Slow inference performance
- Face recognition accuracy issues

### Debug Tools
- AI processing logs
- Model performance metrics
- Embedding visualization tools
- Processing queue monitoring

---

*This document is maintained as part of the LunarVault project and should be updated as AI features are implemented and enhanced.*