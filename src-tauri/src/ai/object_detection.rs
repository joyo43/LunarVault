//! Object detection using YOLOv8 and ONNX Runtime

use anyhow::{Result, anyhow};
use image::{DynamicImage, ImageBuffer, Rgb};
use ndarray::{Array, Array4, Axis};
use ort::{Environment, ExecutionProvider, GraphOptimizationLevel, Session, SessionBuilder, Value};
use std::path::Path;
use std::sync::Arc;

use super::{DetectedObject, BoundingBox};

/// YOLOv8 object detector
pub struct ObjectDetector {
    session: Session,
    class_names: Vec<String>,
    input_size: (usize, usize),
}

impl ObjectDetector {
    /// Create a new object detector
    pub fn new(model_path: &str) -> Result<Self> {
        let environment = Arc::new(Environment::builder().with_name("YOLOv8").build()?);
        
        let session = SessionBuilder::new(&environment)?
            .with_optimization_level(GraphOptimizationLevel::All)?
            .with_intra_threads(4)?
            .with_model_from_file(model_path)?;
        
        // COCO class names for YOLOv8
        let class_names = vec![
            "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck",
            "boat", "traffic light", "fire hydrant", "stop sign", "parking meter", "bench",
            "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra",
            "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee",
            "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove",
            "skateboard", "surfboard", "tennis racket", "bottle", "wine glass", "cup",
            "fork", "knife", "spoon", "bowl", "banana", "apple", "sandwich", "orange",
            "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch",
            "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse",
            "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink",
            "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier",
            "toothbrush"
        ].into_iter().map(|s| s.to_string()).collect();
        
        Ok(Self {
            session,
            class_names,
            input_size: (640, 640),
        })
    }
    
    /// Detect objects in an image
    pub async fn detect_objects(&self, image_path: &Path) -> Result<Vec<DetectedObject>> {
        // Load and preprocess image
        let image = image::open(image_path)
            .map_err(|e| anyhow!("Failed to load image: {}", e))?;
        
        let (original_width, original_height) = (image.width() as f32, image.height() as f32);
        
        // Resize image to model input size
        let resized = image.resize_exact(
            self.input_size.0 as u32,
            self.input_size.1 as u32,
            image::imageops::FilterType::Triangle,
        );
        
        // Convert to RGB and normalize
        let rgb_image = resized.to_rgb8();
        let input_tensor = self.preprocess_image(&rgb_image)?;
        
        // Run inference
        let outputs = self.session.run(vec![Value::from_array(self.session.allocator(), &input_tensor)?])?;
        
        // Post-process results
        let detections = self.postprocess_outputs(
            &outputs[0],
            original_width,
            original_height,
            0.25, // confidence threshold
            0.45, // NMS threshold
        )?;
        
        Ok(detections)
    }
    
    /// Preprocess image for YOLOv8
    fn preprocess_image(&self, image: &ImageBuffer<Rgb<u8>, Vec<u8>>) -> Result<Array4<f32>> {
        let (width, height) = (image.width() as usize, image.height() as usize);
        let mut input = Array4::<f32>::zeros((1, 3, height, width));
        
        for (y, row) in image.rows().enumerate() {
            for (x, pixel) in row.enumerate() {
                let [r, g, b] = pixel.0;
                input[[0, 0, y, x]] = r as f32 / 255.0;
                input[[0, 1, y, x]] = g as f32 / 255.0;
                input[[0, 2, y, x]] = b as f32 / 255.0;
            }
        }
        
        Ok(input)
    }
    
    /// Post-process YOLOv8 outputs
    fn postprocess_outputs(
        &self,
        output: &Value,
        original_width: f32,
        original_height: f32,
        conf_threshold: f32,
        nms_threshold: f32,
    ) -> Result<Vec<DetectedObject>> {
        let output_array = output.try_extract::<f32>()?.view();
        let shape = output_array.shape();
        
        if shape.len() != 3 {
            return Err(anyhow!("Expected 3D output tensor, got {}D", shape.len()));
        }
        
        let num_detections = shape[2];
        let mut detections = Vec::new();
        
        // Scale factors
        let x_scale = original_width / self.input_size.0 as f32;
        let y_scale = original_height / self.input_size.1 as f32;
        
        for i in 0..num_detections {
            let x_center = output_array[[0, 0, i]];
            let y_center = output_array[[0, 1, i]];
            let width = output_array[[0, 2, i]];
            let height = output_array[[0, 3, i]];
            
            // Find class with highest confidence
            let mut max_conf = 0.0;
            let mut max_class = 0;
            
            for class_idx in 0..self.class_names.len() {
                let conf = output_array[[0, 4 + class_idx, i]];
                if conf > max_conf {
                    max_conf = conf;
                    max_class = class_idx;
                }
            }
            
            if max_conf > conf_threshold {
                let x = (x_center - width / 2.0) * x_scale;
                let y = (y_center - height / 2.0) * y_scale;
                let w = width * x_scale;
                let h = height * y_scale;
                
                detections.push(DetectedObject {
                    label: self.class_names[max_class].clone(),
                    confidence: max_conf,
                    bbox: BoundingBox {
                        x: x.max(0.0),
                        y: y.max(0.0),
                        width: w.min(original_width - x.max(0.0)),
                        height: h.min(original_height - y.max(0.0)),
                    },
                });
            }
        }
        
        // Apply Non-Maximum Suppression
        let filtered_detections = self.apply_nms(detections, nms_threshold);
        
        Ok(filtered_detections)
    }
    
    /// Apply Non-Maximum Suppression
    fn apply_nms(&self, mut detections: Vec<DetectedObject>, nms_threshold: f32) -> Vec<DetectedObject> {
        detections.sort_by(|a, b| b.confidence.partial_cmp(&a.confidence).unwrap());
        
        let mut keep = Vec::new();
        let mut suppressed = vec![false; detections.len()];
        
        for i in 0..detections.len() {
            if suppressed[i] {
                continue;
            }
            
            keep.push(detections[i].clone());
            
            for j in (i + 1)..detections.len() {
                if suppressed[j] {
                    continue;
                }
                
                let iou = self.calculate_iou(&detections[i].bbox, &detections[j].bbox);
                if iou > nms_threshold {
                    suppressed[j] = true;
                }
            }
        }
        
        keep
    }
    
    /// Calculate Intersection over Union
    fn calculate_iou(&self, box1: &BoundingBox, box2: &BoundingBox) -> f32 {
        let x1 = box1.x.max(box2.x);
        let y1 = box1.y.max(box2.y);
        let x2 = (box1.x + box1.width).min(box2.x + box2.width);
        let y2 = (box1.y + box1.height).min(box2.y + box2.height);
        
        if x2 <= x1 || y2 <= y1 {
            return 0.0;
        }
        
        let intersection = (x2 - x1) * (y2 - y1);
        let area1 = box1.width * box1.height;
        let area2 = box2.width * box2.height;
        let union = area1 + area2 - intersection;
        
        intersection / union
    }
}