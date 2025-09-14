//! AI module for object detection, face recognition, and image analysis

pub mod object_detection;
pub mod clip_embeddings;
pub mod face_detection;

use std::path::Path;
use anyhow::Result;

pub use object_detection::ObjectDetector;
pub use clip_embeddings::ClipEmbedder;
pub use face_detection::{FaceDetector, DetectedFace, Person};

/// AI Services container
pub struct AIServices {
    pub object_detector: ObjectDetector,
    pub clip_embedder: ClipEmbedder,
    pub face_detector: FaceDetector,
}

/// Initialize AI services
pub fn init_ai_services() -> Result<AIServices> {
    let object_detector = ObjectDetector::new("models/yolov8n.onnx")?;
    let clip_embedder = ClipEmbedder::new("models/clip-vit-base-patch32")?;
    let face_detector = FaceDetector::new(
        "models/retinaface.onnx",
        "models/arcface.onnx"
    )?;
    
    Ok(AIServices {
        object_detector,
        clip_embedder,
        face_detector,
    })
}

/// Complete AI processing results
#[derive(Debug)]
pub struct AIProcessingResult {
    pub objects: Vec<DetectedObject>,
    pub faces: Vec<DetectedFace>,
    pub clip_embeddings: Vec<f32>,
}

/// Process a photo with all AI services
pub async fn process_photo(
    services: &AIServices,
    image_path: &Path,
) -> Result<AIProcessingResult> {
    let objects = services.object_detector.detect_objects(image_path).await?;
    let faces = services.face_detector.detect_faces(image_path).await?;
    let clip_embeddings = services.clip_embedder.generate_embeddings(image_path).await?;
    
    Ok(AIProcessingResult {
        objects,
        faces,
        clip_embeddings,
    })
}

/// Process faces for recognition (generate embeddings)
pub async fn process_faces_for_recognition(
    services: &AIServices,
    faces: &mut [DetectedFace],
    image_path: &Path,
) -> Result<()> {
    let image = image::open(image_path)?;
    
    for face in faces.iter_mut() {
        // Extract face region from image
        let face_image = extract_face_region(&image, &face.bbox)?;
        
        // Generate embedding
        let embedding = services.face_detector.generate_face_embedding(&face_image).await?;
        face.embedding = Some(embedding);
    }
    
    Ok(())
}

/// Extract face region from image based on bounding box
fn extract_face_region(image: &image::DynamicImage, bbox: &BoundingBox) -> Result<image::DynamicImage> {
    let x = bbox.x.max(0.0) as u32;
    let y = bbox.y.max(0.0) as u32;
    let width = bbox.width.min(image.width() as f32 - x as f32) as u32;
    let height = bbox.height.min(image.height() as f32 - y as f32) as u32;
    
    if width == 0 || height == 0 {
        return Err(anyhow::anyhow!("Invalid face bounding box"));
    }
    
    Ok(image.crop_imm(x, y, width, height))
}

#[derive(Debug, Clone)]
pub struct DetectedObject {
    pub label: String,
    pub confidence: f32,
    pub bbox: BoundingBox,
}

#[derive(Debug, Clone)]
pub struct BoundingBox {
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
}