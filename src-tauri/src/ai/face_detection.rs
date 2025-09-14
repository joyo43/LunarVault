//! Face detection and recognition using RetinaFace and ArcFace

use anyhow::{Result, anyhow};
use image::{DynamicImage, ImageBuffer, Rgb};
use ndarray::{Array, Array4, Axis};
use ort::{Environment, ExecutionProvider, GraphOptimizationLevel, Session, SessionBuilder, Value};
use std::path::Path;
use std::sync::Arc;

use super::BoundingBox;

/// Face detection and recognition system
pub struct FaceDetector {
    detection_session: Session,
    recognition_session: Session,
    input_size: (usize, usize),
}

#[derive(Debug, Clone)]
pub struct DetectedFace {
    pub bbox: BoundingBox,
    pub confidence: f32,
    pub landmarks: Vec<(f32, f32)>,
    pub embedding: Option<Vec<f32>>,
}

#[derive(Debug, Clone)]
pub struct Person {
    pub id: i32,
    pub name: Option<String>,
    pub representative_embedding: Vec<f32>,
    pub face_count: i32,
}

impl FaceDetector {
    /// Create a new face detector
    pub fn new(detection_model_path: &str, recognition_model_path: &str) -> Result<Self> {
        let environment = Arc::new(Environment::builder().with_name("FaceDetection").build()?);
        
        // Load RetinaFace detection model
        let detection_session = SessionBuilder::new(&environment)?
            .with_optimization_level(GraphOptimizationLevel::All)?
            .with_intra_threads(4)?
            .with_model_from_file(detection_model_path)?;
        
        // Load ArcFace recognition model
        let recognition_session = SessionBuilder::new(&environment)?
            .with_optimization_level(GraphOptimizationLevel::All)?
            .with_intra_threads(4)?
            .with_model_from_file(recognition_model_path)?;
        
        Ok(Self {
            detection_session,
            recognition_session,
            input_size: (640, 640),
        })
    }
    
    /// Detect faces in an image
    pub async fn detect_faces(&self, image_path: &Path) -> Result<Vec<DetectedFace>> {
        let image = image::open(image_path)
            .map_err(|e| anyhow!("Failed to load image: {}", e))?;
        
        self.detect_faces_from_image(&image).await
    }
    
    /// Detect faces from a DynamicImage
    pub async fn detect_faces_from_image(&self, image: &DynamicImage) -> Result<Vec<DetectedFace>> {
        let preprocessed = self.preprocess_image_for_detection(image)?;
        
        // Run inference
        let outputs = self.detection_session.run(vec![preprocessed])?;
        
        // Parse detection results
        self.parse_detection_results(&outputs, image.width(), image.height())
    }
    
    /// Generate face embedding for recognition
    pub async fn generate_face_embedding(&self, face_image: &DynamicImage) -> Result<Vec<f32>> {
        let preprocessed = self.preprocess_image_for_recognition(face_image)?;
        
        // Run inference
        let outputs = self.recognition_session.run(vec![preprocessed])?;
        
        // Extract embedding
        self.extract_embedding(&outputs)
    }
    
    /// Compare two face embeddings
    pub fn compare_embeddings(&self, embedding1: &[f32], embedding2: &[f32]) -> f32 {
        // Cosine similarity
        let dot_product: f32 = embedding1.iter().zip(embedding2.iter()).map(|(a, b)| a * b).sum();
        let norm1: f32 = embedding1.iter().map(|x| x * x).sum::<f32>().sqrt();
        let norm2: f32 = embedding2.iter().map(|x| x * x).sum::<f32>().sqrt();
        
        if norm1 == 0.0 || norm2 == 0.0 {
            0.0
        } else {
            dot_product / (norm1 * norm2)
        }
    }
    
    /// Find matching person for a face embedding
    pub fn find_matching_person(&self, face_embedding: &[f32], known_people: &[Person], threshold: f32) -> Option<&Person> {
        let mut best_match: Option<&Person> = None;
        let mut best_similarity = threshold;
        
        for person in known_people {
            let similarity = self.compare_embeddings(face_embedding, &person.representative_embedding);
            if similarity > best_similarity {
                best_similarity = similarity;
                best_match = Some(person);
            }
        }
        
        best_match
    }
    
    fn preprocess_image_for_detection(&self, image: &DynamicImage) -> Result<Value> {
        let resized = image.resize_exact(
            self.input_size.0 as u32,
            self.input_size.1 as u32,
            image::imageops::FilterType::Lanczos3,
        );
        
        let rgb_image = resized.to_rgb8();
        let mut input_tensor = Array4::<f32>::zeros((1, 3, self.input_size.1, self.input_size.0));
        
        for (y, row) in rgb_image.rows().enumerate() {
            for (x, pixel) in row.enumerate() {
                let [r, g, b] = pixel.0;
                // Normalize to [0, 1] and convert to CHW format
                input_tensor[[0, 0, y, x]] = r as f32 / 255.0;
                input_tensor[[0, 1, y, x]] = g as f32 / 255.0;
                input_tensor[[0, 2, y, x]] = b as f32 / 255.0;
            }
        }
        
        Ok(Value::from_array(input_tensor)?)
    }
    
    fn preprocess_image_for_recognition(&self, image: &DynamicImage) -> Result<Value> {
        // ArcFace typically uses 112x112 input
        let resized = image.resize_exact(112, 112, image::imageops::FilterType::Lanczos3);
        let rgb_image = resized.to_rgb8();
        let mut input_tensor = Array4::<f32>::zeros((1, 3, 112, 112));
        
        for (y, row) in rgb_image.rows().enumerate() {
            for (x, pixel) in row.enumerate() {
                let [r, g, b] = pixel.0;
                // Normalize to [-1, 1] for ArcFace
                input_tensor[[0, 0, y, x]] = (r as f32 / 127.5) - 1.0;
                input_tensor[[0, 1, y, x]] = (g as f32 / 127.5) - 1.0;
                input_tensor[[0, 2, y, x]] = (b as f32 / 127.5) - 1.0;
            }
        }
        
        Ok(Value::from_array(input_tensor)?)
    }
    
    fn parse_detection_results(&self, outputs: &[Value], img_width: u32, img_height: u32) -> Result<Vec<DetectedFace>> {
        let mut faces = Vec::new();
        
        // This is a simplified parser - actual RetinaFace output parsing would be more complex
        if let Some(detections) = outputs.get(0) {
            let detection_array = detections.try_extract_tensor::<f32>()?;
            let detection_view = detection_array.view();
            
            // Assuming output format: [batch, num_detections, 15]
            // where 15 = [x1, y1, x2, y2, confidence, 5 landmarks (x,y pairs)]
            if detection_view.ndim() == 3 {
                let num_detections = detection_view.shape()[1];
                
                for i in 0..num_detections {
                    let confidence = detection_view[[0, i, 4]];
                    
                    if confidence > 0.5 { // Confidence threshold
                        let x1 = detection_view[[0, i, 0]] * img_width as f32;
                        let y1 = detection_view[[0, i, 1]] * img_height as f32;
                        let x2 = detection_view[[0, i, 2]] * img_width as f32;
                        let y2 = detection_view[[0, i, 3]] * img_height as f32;
                        
                        let bbox = BoundingBox {
                            x: x1,
                            y: y1,
                            width: x2 - x1,
                            height: y2 - y1,
                        };
                        
                        // Extract landmarks
                        let mut landmarks = Vec::new();
                        for j in 0..5 {
                            let lx = detection_view[[0, i, 5 + j * 2]] * img_width as f32;
                            let ly = detection_view[[0, i, 5 + j * 2 + 1]] * img_height as f32;
                            landmarks.push((lx, ly));
                        }
                        
                        faces.push(DetectedFace {
                            bbox,
                            confidence,
                            landmarks,
                            embedding: None,
                        });
                    }
                }
            }
        }
        
        Ok(faces)
    }
    
    fn extract_embedding(&self, outputs: &[Value]) -> Result<Vec<f32>> {
        if let Some(embedding_output) = outputs.get(0) {
            let embedding_array = embedding_output.try_extract_tensor::<f32>()?;
            let embedding_view = embedding_array.view();
            
            // Convert to Vec<f32>
            Ok(embedding_view.iter().cloned().collect())
        } else {
            Err(anyhow!("No embedding output found"))
        }
    }
}
