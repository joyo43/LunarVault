//! CLIP embeddings for semantic image search

use anyhow::{Result, anyhow};
use image::DynamicImage;
use ndarray::{Array, Array4};
use ort::{Environment, ExecutionProvider, GraphOptimizationLevel, Session, SessionBuilder, Value};
use std::path::Path;
use std::sync::Arc;
use tokenizers::Tokenizer;

/// CLIP embedder for generating image and text embeddings
pub struct ClipEmbedder {
    image_session: Session,
    text_session: Session,
    tokenizer: Tokenizer,
    image_size: (usize, usize),
}

impl ClipEmbedder {
    /// Create a new CLIP embedder
    pub fn new(model_dir: &str) -> Result<Self> {
        let environment = Arc::new(Environment::builder().with_name("CLIP").build()?);
        
        // Load image encoder
        let image_model_path = format!("{}/image_encoder.onnx", model_dir);
        let image_session = SessionBuilder::new(&environment)?
            .with_optimization_level(GraphOptimizationLevel::All)?
            .with_intra_threads(4)?
            .with_model_from_file(&image_model_path)?;
        
        // Load text encoder
        let text_model_path = format!("{}/text_encoder.onnx", model_dir);
        let text_session = SessionBuilder::new(&environment)?
            .with_optimization_level(GraphOptimizationLevel::All)?
            .with_intra_threads(4)?
            .with_model_from_file(&text_model_path)?;
        
        // Load tokenizer
        let tokenizer_path = format!("{}/tokenizer.json", model_dir);
        let tokenizer = Tokenizer::from_file(&tokenizer_path)
            .map_err(|e| anyhow!("Failed to load tokenizer: {}", e))?;
        
        Ok(Self {
            image_session,
            text_session,
            tokenizer,
            image_size: (224, 224),
        })
    }
    
    /// Generate embeddings for an image
    pub async fn generate_embeddings(&self, image_path: &Path) -> Result<Vec<f32>> {
        // Load and preprocess image
        let image = image::open(image_path)
            .map_err(|e| anyhow!("Failed to load image: {}", e))?;
        
        let preprocessed = self.preprocess_image(&image)?;
        
        // Run inference
        let outputs = self.image_session.run(vec![Value::from_array(self.image_session.allocator(), &preprocessed)?])?;
        
        // Extract embeddings
        let embeddings = outputs[0].try_extract::<f32>()?.view();
        let embedding_vec: Vec<f32> = embeddings.iter().cloned().collect();
        
        // Normalize embeddings
        let normalized = self.normalize_vector(&embedding_vec);
        
        Ok(normalized)
    }
    
    /// Generate embeddings for text
    pub async fn generate_text_embeddings(&self, text: &str) -> Result<Vec<f32>> {
        // Tokenize text
        let encoding = self.tokenizer.encode(text, false)
            .map_err(|e| anyhow!("Failed to tokenize text: {}", e))?;
        
        let input_ids = encoding.get_ids();
        let attention_mask = encoding.get_attention_mask();
        
        // Pad or truncate to fixed length (77 tokens for CLIP)
        let max_length = 77;
        let mut padded_ids = vec![0u32; max_length];
        let mut padded_mask = vec![0u32; max_length];
        
        let copy_length = input_ids.len().min(max_length);
        padded_ids[..copy_length].copy_from_slice(&input_ids[..copy_length]);
        padded_mask[..copy_length].copy_from_slice(&attention_mask[..copy_length]);
        
        // Convert to tensors
        let input_ids_tensor = Array::from_shape_vec((1, max_length), 
            padded_ids.into_iter().map(|x| x as i64).collect())?;
        let attention_mask_tensor = Array::from_shape_vec((1, max_length), 
            padded_mask.into_iter().map(|x| x as i64).collect())?;
        
        // Run inference
        let outputs = self.text_session.run(vec![
            Value::from_array(self.text_session.allocator(), &input_ids_tensor)?,
            Value::from_array(self.text_session.allocator(), &attention_mask_tensor)?,
        ])?;
        
        // Extract embeddings
        let embeddings = outputs[0].try_extract::<f32>()?.view();
        let embedding_vec: Vec<f32> = embeddings.iter().cloned().collect();
        
        // Normalize embeddings
        let normalized = self.normalize_vector(&embedding_vec);
        
        Ok(normalized)
    }
    
    /// Calculate cosine similarity between two embeddings
    pub fn cosine_similarity(&self, a: &[f32], b: &[f32]) -> f32 {
        if a.len() != b.len() {
            return 0.0;
        }
        
        let dot_product: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
        let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
        let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
        
        if norm_a == 0.0 || norm_b == 0.0 {
            return 0.0;
        }
        
        dot_product / (norm_a * norm_b)
    }
    
    /// Preprocess image for CLIP
    fn preprocess_image(&self, image: &DynamicImage) -> Result<Array4<f32>> {
        // Resize image
        let resized = image.resize_exact(
            self.image_size.0 as u32,
            self.image_size.1 as u32,
            image::imageops::FilterType::Triangle,
        );
        
        let rgb_image = resized.to_rgb8();
        let (width, height) = (rgb_image.width() as usize, rgb_image.height() as usize);
        
        let mut input = Array4::<f32>::zeros((1, 3, height, width));
        
        // CLIP normalization values
        let mean = [0.48145466, 0.4578275, 0.40821073];
        let std = [0.26862954, 0.26130258, 0.27577711];
        
        for (y, row) in rgb_image.rows().enumerate() {
            for (x, pixel) in row.enumerate() {
                let [r, g, b] = pixel.0;
                
                // Normalize pixel values
                input[[0, 0, y, x]] = (r as f32 / 255.0 - mean[0]) / std[0];
                input[[0, 1, y, x]] = (g as f32 / 255.0 - mean[1]) / std[1];
                input[[0, 2, y, x]] = (b as f32 / 255.0 - mean[2]) / std[2];
            }
        }
        
        Ok(input)
    }
    
    /// Normalize a vector to unit length
    fn normalize_vector(&self, vector: &[f32]) -> Vec<f32> {
        let norm: f32 = vector.iter().map(|x| x * x).sum::<f32>().sqrt();
        
        if norm == 0.0 {
            return vector.to_vec();
        }
        
        vector.iter().map(|x| x / norm).collect()
    }
}

/// Search photos by semantic similarity
pub async fn search_similar_photos(
    embedder: &ClipEmbedder,
    query_text: &str,
    photo_embeddings: &[(i32, Vec<f32>)], // (photo_id, embeddings)
    threshold: f32,
    limit: usize,
) -> Result<Vec<(i32, f32)>> {
    // Generate query embeddings
    let query_embeddings = embedder.generate_text_embeddings(query_text).await?;
    
    // Calculate similarities
    let mut similarities: Vec<(i32, f32)> = photo_embeddings
        .iter()
        .map(|(photo_id, embeddings)| {
            let similarity = embedder.cosine_similarity(&query_embeddings, embeddings);
            (*photo_id, similarity)
        })
        .filter(|(_, similarity)| *similarity > threshold)
        .collect();
    
    // Sort by similarity (descending)
    similarities.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    
    // Limit results
    similarities.truncate(limit);
    
    Ok(similarities)
}