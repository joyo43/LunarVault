//! Metadata extraction module for LunarVault
//! 
//! This module provides comprehensive metadata extraction capabilities
//! for photos and videos using the kamadak-exif library.

use exif::{In, Reader, Tag};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs::File;
use std::io::BufReader;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhotoMetadata {
    pub camera_make: Option<String>,
    pub camera_model: Option<String>,
    pub date_taken: Option<String>,
    pub original_date: Option<String>,
    pub iso: Option<String>,
    pub aperture: Option<String>,
    pub shutter_speed: Option<String>,
    pub focal_length: Option<String>,
    pub image_width: Option<u32>,
    pub image_height: Option<u32>,
    pub orientation: Option<String>,
    pub software: Option<String>,
    pub lens_make: Option<String>,
    pub lens_model: Option<String>,
    pub gps_latitude: Option<String>,
    pub gps_longitude: Option<String>,
    pub gps_altitude: Option<String>,
    pub color_space: Option<String>,
    pub white_balance: Option<String>,
    pub flash: Option<String>,
    pub exposure_mode: Option<String>,
    pub scene_type: Option<String>,
    pub all_tags: HashMap<String, String>,
}

impl Default for PhotoMetadata {
    fn default() -> Self {
        Self {
            camera_make: None,
            camera_model: None,
            date_taken: None,
            original_date: None,
            iso: None,
            aperture: None,
            shutter_speed: None,
            focal_length: None,
            image_width: None,
            image_height: None,
            orientation: None,
            software: None,
            lens_make: None,
            lens_model: None,
            gps_latitude: None,
            gps_longitude: None,
            gps_altitude: None,
            color_space: None,
            white_balance: None,
            flash: None,
            exposure_mode: None,
            scene_type: None,
            all_tags: HashMap::new(),
        }
    }
}

#[derive(Debug, thiserror::Error)]
pub enum MetadataError {
    #[error("File not found: {0}")]
    FileNotFound(String),
    #[error("IO error: {0}")]
    IoError(#[from] std::io::Error),
    #[error("EXIF parsing error: {0}")]
    ExifError(#[from] exif::Error),
    #[error("Invalid file format")]
    InvalidFormat,
}

pub type Result<T> = std::result::Result<T, MetadataError>;

/// Extract comprehensive metadata from an image file
pub fn extract_metadata<P: AsRef<Path>>(path: P) -> Result<PhotoMetadata> {
    let path = path.as_ref();
    
    if !path.exists() {
        return Err(MetadataError::FileNotFound(path.to_string_lossy().to_string()));
    }
    
    let file = File::open(path)?;
    let mut bufreader = BufReader::new(&file);
    let exifreader = Reader::new();
    
    let exif = exifreader.read_from_container(&mut bufreader)?;
    
    let mut metadata = PhotoMetadata::default();
    
    // Extract all fields and populate both specific fields and all_tags
    for field in exif.fields() {
        let tag_name = format!("{}", field.tag);
        let tag_value = field.display_value().with_unit(&exif).to_string();
        
        // Store in all_tags
        metadata.all_tags.insert(tag_name.clone(), tag_value.clone());
        
        // Extract specific commonly used fields
        match field.tag {
            Tag::Make => metadata.camera_make = Some(tag_value),
            Tag::Model => metadata.camera_model = Some(tag_value),
            Tag::DateTime => metadata.date_taken = Some(tag_value),
            Tag::DateTimeOriginal => metadata.original_date = Some(tag_value),
            Tag::PhotographicSensitivity => metadata.iso = Some(tag_value),
            Tag::FNumber => metadata.aperture = Some(format!("f/{}", tag_value)),
            Tag::ExposureTime => metadata.shutter_speed = Some(format!("{} sec", tag_value)),
            Tag::FocalLength => metadata.focal_length = Some(format!("{} mm", tag_value)),
            Tag::PixelXDimension => {
                if let Ok(width) = tag_value.parse::<u32>() {
                    metadata.image_width = Some(width);
                }
            },
            Tag::PixelYDimension => {
                if let Ok(height) = tag_value.parse::<u32>() {
                    metadata.image_height = Some(height);
                }
            },
            Tag::Orientation => metadata.orientation = Some(tag_value),
            Tag::Software => metadata.software = Some(tag_value),
            Tag::LensMake => metadata.lens_make = Some(tag_value),
            Tag::LensModel => metadata.lens_model = Some(tag_value),
            Tag::ColorSpace => metadata.color_space = Some(tag_value),
            Tag::WhiteBalance => metadata.white_balance = Some(tag_value),
            Tag::Flash => metadata.flash = Some(tag_value),
            Tag::ExposureMode => metadata.exposure_mode = Some(tag_value),
            Tag::SceneCaptureType => metadata.scene_type = Some(tag_value),
            _ => {}
        }
    }
    
    // Try to extract GPS information if available
    if let Some(gps_lat_field) = exif.get_field(Tag::GPSLatitude, In::PRIMARY) {
        metadata.gps_latitude = Some(gps_lat_field.display_value().with_unit(&exif).to_string());
    }
    
    if let Some(gps_lon_field) = exif.get_field(Tag::GPSLongitude, In::PRIMARY) {
        metadata.gps_longitude = Some(gps_lon_field.display_value().with_unit(&exif).to_string());
    }
    
    if let Some(gps_alt_field) = exif.get_field(Tag::GPSAltitude, In::PRIMARY) {
        metadata.gps_altitude = Some(gps_alt_field.display_value().with_unit(&exif).to_string());
    }
    
    Ok(metadata)
}

/// Extract basic metadata for quick operations (camera info, date, dimensions)
pub fn extract_basic_metadata<P: AsRef<Path>>(path: P) -> Result<PhotoMetadata> {
    let path = path.as_ref();
    
    if !path.exists() {
        return Err(MetadataError::FileNotFound(path.to_string_lossy().to_string()));
    }
    
    let file = File::open(path)?;
    let mut bufreader = BufReader::new(&file);
    let exifreader = Reader::new();
    
    let exif = exifreader.read_from_container(&mut bufreader)?;
    
    let mut metadata = PhotoMetadata::default();
    
    // Extract only essential fields for performance
    let essential_tags = [
        Tag::Make,
        Tag::Model,
        Tag::DateTime,
        Tag::DateTimeOriginal,
        Tag::PixelXDimension,
        Tag::PixelYDimension,
        Tag::Orientation,
    ];
    
    for &tag in &essential_tags {
        if let Some(field) = exif.get_field(tag, In::PRIMARY) {
            let tag_value = field.display_value().with_unit(&exif).to_string();
            
            match tag {
                Tag::Make => metadata.camera_make = Some(tag_value),
                Tag::Model => metadata.camera_model = Some(tag_value),
                Tag::DateTime => metadata.date_taken = Some(tag_value),
                Tag::DateTimeOriginal => metadata.original_date = Some(tag_value),
                Tag::PixelXDimension => {
                    if let Ok(width) = tag_value.parse::<u32>() {
                        metadata.image_width = Some(width);
                    }
                },
                Tag::PixelYDimension => {
                    if let Ok(height) = tag_value.parse::<u32>() {
                        metadata.image_height = Some(height);
                    }
                },
                Tag::Orientation => metadata.orientation = Some(tag_value),
                _ => {}
            }
        }
    }
    
    Ok(metadata)
}

/// Check if a file has EXIF metadata
pub fn has_metadata<P: AsRef<Path>>(path: P) -> bool {
    let path = path.as_ref();
    
    if !path.exists() {
        return false;
    }
    
    match File::open(path) {
        Ok(file) => {
            let mut bufreader = BufReader::new(&file);
            let exifreader = Reader::new();
            
            match exifreader.read_from_container(&mut bufreader) {
                Ok(exif) => exif.fields().len() > 0,
                Err(_) => false,
            }
        }
        Err(_) => false,
    }
}

/// Get supported file extensions for metadata extraction
pub fn supported_extensions() -> Vec<&'static str> {
    vec!["jpg", "jpeg", "tiff", "tif"]
}

/// Check if file extension is supported for metadata extraction
pub fn is_supported_format<P: AsRef<Path>>(path: P) -> bool {
    let path = path.as_ref();
    
    if let Some(extension) = path.extension() {
        if let Some(ext_str) = extension.to_str() {
            let ext_lower = ext_str.to_lowercase();
            return supported_extensions().contains(&ext_lower.as_str());
        }
    }
    
    false
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    
    #[test]
    fn test_supported_extensions() {
        let extensions = supported_extensions();
        assert!(extensions.contains(&"jpg"));
        assert!(extensions.contains(&"jpeg"));
        assert!(extensions.contains(&"tiff"));
    }
    
    #[test]
    fn test_is_supported_format() {
        assert!(is_supported_format("test.jpg"));
        assert!(is_supported_format("test.JPEG"));
        assert!(is_supported_format("test.tiff"));
        assert!(!is_supported_format("test.png"));
        assert!(!is_supported_format("test.txt"));
    }
    
    #[test]
    fn test_extract_metadata_nonexistent_file() {
        let result = extract_metadata("nonexistent.jpg");
        assert!(result.is_err());
        assert!(matches!(result.unwrap_err(), MetadataError::FileNotFound(_)));
    }
}