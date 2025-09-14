//! Photos API endpoints

use axum::{
    extract::{Multipart, Path, Query, DefaultBodyLimit},
    http::{HeaderMap, StatusCode},
    response::{Json, Response},
    routing::{get, post, delete},
    Router,
    Extension,
    body::Body,
};
use std::sync::Arc;
use diesel::prelude::*;
use image::ImageFormat;
use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    path::Path as StdPath,
};
use crate::utils::get_app_paths;
use utoipa::{ToSchema, IntoParams};
use uuid::Uuid;


use crate::database::{
    models::{NewPhoto, Photo, NewObject},
    schema::{photos, objects},
    DbConnection,
};
// use crate::ai::{ObjectDetector, ClipEmbedder}; // Temporarily disabled

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct PhotoResponse {
    pub id: i32,
    pub filename: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub file_hash: String,
    pub file_size: i64,
    pub mime_type: String,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub taken_at: Option<String>,
    pub created_at: String,
    // EXIF metadata fields
    pub camera_make: Option<String>,
    pub camera_model: Option<String>,
    pub lens_model: Option<String>,
    pub focal_length: Option<f32>,
    pub aperture: Option<f32>,
    pub shutter_speed: Option<String>,
    pub iso: Option<i32>,
    pub flash_used: Option<bool>,
    pub orientation: Option<i32>,
    pub gps_latitude: Option<f32>,
    pub gps_longitude: Option<f32>,
    pub gps_altitude: Option<f32>,
    pub exposure_mode: Option<String>,
    pub white_balance: Option<String>,
    pub metering_mode: Option<String>,
    // Extended EXIF metadata fields
    pub software: Option<String>,
    pub color_space: Option<String>,
    pub exposure_bias: Option<f32>,
    pub max_aperture: Option<f32>,
    pub subject_distance: Option<f32>,
    pub scene_capture_type: Option<String>,
    pub gain_control: Option<String>,
    pub contrast: Option<String>,
    pub saturation: Option<String>,
    pub sharpness: Option<String>,
    pub digital_zoom_ratio: Option<f32>,
    pub focal_length_35mm: Option<i32>,
}

#[derive(Debug, Deserialize, ToSchema, IntoParams)]
pub struct PhotosQuery {
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

fn default_limit() -> i64 {
    20
}

#[derive(Debug, Serialize, ToSchema)]
pub struct PhotosListResponse {
    pub photos: Vec<PhotoResponse>,
    pub total: i64,
    pub page: i64,
    pub limit: i64,
}

pub type PhotosState = Arc<PhotosConfig>;

pub struct PhotosConfig {
    pub upload_dir: String,
    pub thumbnail_dir: String,
}

pub fn router() -> Router {
    Router::new()
        .route("/upload", post(upload_photo))
        .route("/", get(get_photos))
        .route("/:id", get(get_photo_by_id))
        .route("/:id", delete(delete_photo))
        .route("/:id/thumbnail", get(get_photo_thumbnail))
        .layer(DefaultBodyLimit::max(50 * 1024 * 1024)) // 50MB limit
}

#[utoipa::path(
    post,
    path = "/api/photos/upload",
    responses(
        (status = 201, description = "Photo uploaded successfully", body = PhotoResponse),
        (status = 400, description = "Invalid file or request"),
        (status = 409, description = "Photo already exists")
    )
)]
#[axum::debug_handler]
pub async fn upload_photo(
    Extension(user): Extension<crate::database::models::User>,
    mut multipart: Multipart,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    let user_id = user.id;
    
    while let Some(field) = multipart.next_field().await.map_err(|e| {
        eprintln!("Failed to read multipart field: {}", e);
        (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error": format!("Failed to read multipart data: {}", e)})),
        )
    })? {
        let name = field.name().unwrap_or("").to_string();
        
        if name == "file" {
            let filename = field.file_name().unwrap_or("unknown").to_string();
            let content_type = field.content_type().unwrap_or("application/octet-stream").to_string();
            let data = field.bytes().await.map_err(|e| {
                eprintln!("Failed to read field bytes: {}", e);
                (
                    StatusCode::BAD_REQUEST,
                    Json(serde_json::json!({"error": format!("Failed to read file data: {}", e)})),
                )
            })?;
            
            // Validate file type
            if !is_supported_image_type(&content_type) {
                return Err((
                    StatusCode::BAD_REQUEST,
                    Json(serde_json::json!({"error": "Unsupported file type"})),
                ));
            }
            
            // Calculate file hash
            let mut hasher = Sha256::new();
            hasher.update(&data);
            let file_hash = format!("{:x}", hasher.finalize());
            
            // Check for duplicates
            let existing_photo = photos::table
                .filter(photos::file_hash.eq(&file_hash))
                .filter(photos::user_id.eq(user_id))
                .first::<Photo>(&mut conn)
                .optional();
            
            match existing_photo {
                Ok(Some(photo)) => {
                    return Ok(Json(serde_json::to_value(photo_to_response(photo)).unwrap()));
                }
                Ok(None) => {}
                Err(_) => {
                    return Err((
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(serde_json::json!({"error": "Database error"})),
                    ));
                }
            }
            
            // Generate unique filename
            let file_extension = StdPath::new(&filename)
                .extension()
                .and_then(|ext| ext.to_str())
                .unwrap_or("jpg");
            let unique_filename = format!("{}.{}", Uuid::new_v4(), file_extension);
            
            // Get upload directory using cross-platform paths
            let app_paths = get_app_paths().map_err(|_| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({"error": "Failed to initialize app paths"})),
                )
            })?;
            
            let upload_dir = app_paths.get_uploads_dir().to_string_lossy().to_string();
            
            // Create upload directory if it doesn't exist
            fs::create_dir_all(&upload_dir).map_err(|_| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({"error": "Failed to create upload directory"})),
                )
            })?;
            
            // Save original file
            let file_path = format!("{}/{}", upload_dir, unique_filename);
            let mut file = fs::File::create(&file_path).map_err(|_| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({"error": "Failed to create file"})),
                )
            })?;
            file.write_all(&data).map_err(|_| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({"error": "Failed to write file"})),
                )
            })?;
            
            // Get thumbnail directory using cross-platform paths
            let thumbnail_dir = app_paths.get_thumbnails_dir().to_string_lossy().to_string();
            
            // Generate thumbnail
            let thumbnail_path = generate_thumbnail(&file_path, &thumbnail_dir, &unique_filename)?;
            
            // Get image dimensions
            let (width, height) = get_image_dimensions(&file_path)?;
            
            // Extract metadata
             let metadata = crate::metadata::extract_basic_metadata(&file_path).unwrap_or_default();
            
            // Save to database
            let new_photo = NewPhoto {
                user_id: user_id,
                filename: filename.clone(),
                file_path: file_path.clone(),
                thumbnail_path: Some(thumbnail_path),
                file_hash: file_hash.clone(),
                file_size: data.len() as i64,
                mime_type: content_type,
                width: Some(width),
                height: Some(height),
                taken_at: metadata.date_taken.and_then(|dt| chrono::NaiveDateTime::parse_from_str(&dt, "%Y-%m-%d %H:%M:%S").ok()),
                // EXIF metadata fields
                camera_make: metadata.camera_make,
                camera_model: metadata.camera_model,
                lens_model: metadata.lens_model,
                focal_length: metadata.focal_length.and_then(|f| f.parse::<f32>().ok()),
                aperture: metadata.aperture.and_then(|a| a.parse::<f32>().ok()),
                shutter_speed: metadata.shutter_speed,
                iso: metadata.iso.and_then(|i| i.parse::<i32>().ok()),
                flash_used: metadata.flash.map(|f| f.to_lowercase().contains("fired")),
                orientation: metadata.orientation.and_then(|o| o.parse::<i32>().ok()),
                gps_latitude: metadata.gps_latitude.and_then(|lat| lat.parse::<f32>().ok()),
                gps_longitude: metadata.gps_longitude.and_then(|lon| lon.parse::<f32>().ok()),
                gps_altitude: metadata.gps_altitude.and_then(|alt| alt.parse::<f32>().ok()),
                exposure_mode: metadata.exposure_mode,
                white_balance: metadata.white_balance,
                metering_mode: None, // Not available in current metadata
                // Extended EXIF metadata fields
                software: metadata.software,
                color_space: metadata.color_space,
                exposure_bias: None, // Not available in current metadata
                max_aperture: None, // Not available in current metadata
                subject_distance: None, // Not available in current metadata
                scene_capture_type: metadata.scene_type,
                gain_control: None, // Not available in current metadata
                contrast: None, // Not available in current metadata
                saturation: None, // Not available in current metadata
                sharpness: None, // Not available in current metadata
                digital_zoom_ratio: None, // Not available in current metadata
                focal_length_35mm: None, // Not available in current metadata
            };
            
            diesel::insert_into(photos::table)
                .values(&new_photo)
                .execute(&mut conn)
                .map_err(|_| {
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        Json(serde_json::json!({"error": "Failed to save photo to database"})),
                    )
                })?;
            
            let photo = photos::table
        .filter(photos::file_hash.eq(&file_hash))
        .first::<Photo>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to retrieve saved photo"})),
            )
        })?;
            
            // Return the uploaded photo response
            return Ok(Json(serde_json::to_value(photo_to_response(photo)).unwrap()));
}
    }
    
    Err((
        StatusCode::BAD_REQUEST,
        Json(serde_json::json!({"error": "No file uploaded"})),
    ))
}

// Temporarily disabled - depends on AI types
// TODO: Re-enable when AI functionality is restored

#[utoipa::path(
    get,
    path = "/api/photos",
    params(PhotosQuery),
    responses(
        (status = 200, description = "Photos retrieved successfully", body = PhotosListResponse)
    )
)]
pub async fn get_photos(
    Extension(user): Extension<crate::database::models::User>,
    Query(params): Query<PhotosQuery>,
) -> Result<Json<PhotosListResponse>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    let user_id = user.id;
    
    let page = params.page.unwrap_or(1).max(1);
    let limit = params.limit.unwrap_or(20).min(100).max(1);
    let offset = (page - 1) * limit;
    
    let photos: Vec<Photo> = photos::table
        .filter(photos::user_id.eq(user_id))
        .order(photos::created_at.desc())
        .limit(limit)
        .offset(offset)
        .load(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to fetch photos"})),
            )
        })?;
    
    let total: i64 = photos::table
        .filter(photos::user_id.eq(user_id))
        .count()
        .get_result(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to count photos"})),
            )
        })?;
    
    let response = PhotosListResponse {
        photos: photos.into_iter().map(photo_to_response).collect(),
        total,
        page,
        limit,
    };
    
    Ok(Json(response))
}

#[utoipa::path(
    get,
    path = "/api/photos/{id}",
    params(
        ("id" = i32, Path, description = "Photo ID")
    ),
    responses(
        (status = 200, description = "Full-size photo image"),
        (status = 404, description = "Photo not found")
    )
)]
pub async fn get_photo_by_id(
    Extension(user): Extension<crate::database::models::User>,
    Path(photo_id): Path<i32>,
) -> Result<Response<Body>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    // Get the photo from database
    let photo = photos::table
        .filter(photos::id.eq(photo_id))
        .filter(photos::user_id.eq(user.id))
        .first::<Photo>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({"error": "Photo not found"})),
            )
        })?;
    
    // Read the full-size photo file
    let photo_data = fs::read(&photo.file_path).map_err(|_| {
        (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({"error": "Photo file not found"})),
        )
    })?;
    
    // Use the mime_type from the database
    let content_type = &photo.mime_type;
    
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", content_type)
        .header("Cache-Control", "public, max-age=31536000") // Cache for 1 year
        .body(Body::from(photo_data))
        .unwrap())
}

#[utoipa::path(
    get,
    path = "/api/photos/{id}/thumbnail",
    params(
        ("id" = i32, Path, description = "Photo ID")
    ),
    responses(
        (status = 200, description = "Thumbnail image"),
        (status = 404, description = "Photo or thumbnail not found")
    )
)]
pub async fn get_photo_thumbnail(
    Extension(user): Extension<crate::database::models::User>,
    Path(photo_id): Path<i32>,
) -> Result<Response<Body>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    // Get the photo from database
    let photo = photos::table
        .filter(photos::id.eq(photo_id))
        .filter(photos::user_id.eq(user.id))
        .first::<Photo>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({"error": "Photo not found"})),
            )
        })?;
    
    // Check if thumbnail exists
    let thumbnail_path = match photo.thumbnail_path {
        Some(path) => path,
        None => {
            return Err((
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({"error": "Thumbnail not found"})),
            ));
        }
    };
    
    // Read the thumbnail file
    let thumbnail_data = fs::read(&thumbnail_path).map_err(|_| {
        (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({"error": "Thumbnail file not found"})),
        )
    })?;
    
    // Determine content type based on file extension
    let content_type = if thumbnail_path.ends_with(".jpg") || thumbnail_path.ends_with(".jpeg") {
        "image/jpeg"
    } else if thumbnail_path.ends_with(".png") {
        "image/png"
    } else if thumbnail_path.ends_with(".webp") {
        "image/webp"
    } else {
        "image/jpeg" // default
    };
    
    Ok(Response::builder()
        .status(StatusCode::OK)
        .header("Content-Type", content_type)
        .header("Cache-Control", "public, max-age=31536000") // Cache for 1 year
        .body(Body::from(thumbnail_data))
        .unwrap())
}

#[utoipa::path(
    delete,
    path = "/api/photos/{id}",
    params(
        ("id" = i32, Path, description = "Photo ID to delete")
    ),
    responses(
        (status = 200, description = "Photo deleted successfully"),
        (status = 404, description = "Photo not found"),
        (status = 403, description = "Unauthorized to delete this photo")
    )
)]
pub async fn delete_photo(
    Extension(user): Extension<crate::database::models::User>,
    Path(photo_id): Path<i32>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    let user_id = user.id;
    
    // First, get the photo to ensure it exists and belongs to the user
    let photo = photos::table
        .filter(photos::id.eq(photo_id))
        .filter(photos::user_id.eq(user_id))
        .first::<Photo>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({"error": "Photo not found or unauthorized"})),
            )
        })?;
    
    // Delete associated objects first (foreign key constraint)
    diesel::delete(objects::table.filter(objects::photo_id.eq(photo_id)))
        .execute(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to delete associated objects"})),
            )
        })?;
    
    // Delete the photo from database
    diesel::delete(photos::table.filter(photos::id.eq(photo_id)))
        .execute(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to delete photo from database"})),
            )
        })?;
    
    // Delete the actual file
    if let Err(_) = fs::remove_file(&photo.file_path) {
        // Log the error but don't fail the request since the DB record is already deleted
        eprintln!("Warning: Failed to delete photo file: {}", photo.file_path);
    }
    
    // Delete the thumbnail file if it exists
    if let Some(thumbnail_path) = &photo.thumbnail_path {
        if let Err(_) = fs::remove_file(thumbnail_path) {
            // Log the error but don't fail the request
            eprintln!("Warning: Failed to delete thumbnail file: {}", thumbnail_path);
        }
    }
    
    Ok(Json(serde_json::json!({
        "message": "Photo deleted successfully",
        "id": photo_id
    })))
}

fn photo_to_response(photo: Photo) -> PhotoResponse {
    PhotoResponse {
        id: photo.id,
        filename: photo.filename,
        file_path: photo.file_path,
        thumbnail_path: photo.thumbnail_path,
        file_hash: photo.file_hash,
        file_size: photo.file_size,
        mime_type: photo.mime_type,
        width: photo.width,
        height: photo.height,
        taken_at: photo.taken_at.map(|dt| dt.format("%Y-%m-%dT%H:%M:%S").to_string()),
        created_at: photo.created_at.format("%Y-%m-%dT%H:%M:%S").to_string(),
        // EXIF metadata fields
        camera_make: photo.camera_make,
        camera_model: photo.camera_model,
        lens_model: photo.lens_model,
        focal_length: photo.focal_length,
        aperture: photo.aperture,
        shutter_speed: photo.shutter_speed,
        iso: photo.iso,
        flash_used: photo.flash_used,
        orientation: photo.orientation,
        gps_latitude: photo.gps_latitude,
        gps_longitude: photo.gps_longitude,
        gps_altitude: photo.gps_altitude,
        exposure_mode: photo.exposure_mode,
        white_balance: photo.white_balance,
        metering_mode: photo.metering_mode,
        // Extended EXIF metadata fields
        software: photo.software,
        color_space: photo.color_space,
        exposure_bias: photo.exposure_bias,
        max_aperture: photo.max_aperture,
        subject_distance: photo.subject_distance,
        scene_capture_type: photo.scene_capture_type,
        gain_control: photo.gain_control,
        contrast: photo.contrast,
        saturation: photo.saturation,
        sharpness: photo.sharpness,
        digital_zoom_ratio: photo.digital_zoom_ratio,
        focal_length_35mm: photo.focal_length_35mm,
    }
}

fn is_supported_image_type(content_type: &str) -> bool {
    matches!(
        content_type,
        "image/jpeg" | "image/png" | "image/webp" | "image/gif" | "image/bmp"
    )
}

fn generate_thumbnail(
    original_path: &str,
    thumbnail_dir: &str,
    filename: &str,
) -> Result<String, (StatusCode, Json<serde_json::Value>)> {
    fs::create_dir_all(thumbnail_dir).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({"error": "Failed to create thumbnail directory"})),
        )
    })?;
    
    let thumbnail_filename = format!("thumb_{}", filename);
    let thumbnail_path = format!("{}/{}", thumbnail_dir, thumbnail_filename);
    
    let img = image::open(original_path).map_err(|e| {
        eprintln!("Failed to open image {}: {}", original_path, e);
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({"error": format!("Failed to open image: {}", e)})),
        )
    })?;
    
    let thumbnail = img.thumbnail(300, 300);
    thumbnail.save_with_format(&thumbnail_path, ImageFormat::Jpeg).map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({"error": "Failed to save thumbnail"})),
        )
    })?;
    
    Ok(thumbnail_path)
}

fn get_image_dimensions(
    file_path: &str,
) -> Result<(i32, i32), (StatusCode, Json<serde_json::Value>)> {
    let img = image::open(file_path).map_err(|e| {
        eprintln!("Failed to read image dimensions from {}: {}", file_path, e);
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({"error": format!("Failed to read image dimensions: {}", e)})),
        )
    })?;
    
    Ok((img.width() as i32, img.height() as i32))
}

// Temporarily disabled - depends on AI types
// TODO: Re-enable when AI functionality is restored
// /// Process photo with AI (object detection and embeddings)
// async fn process_photo_ai(
//     photo_id: i32,
//     file_path: &str,
//     detector: &ObjectDetector,
//     embedder: &ClipEmbedder,
// ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
//     let path = std::path::Path::new(file_path);
//     
//     // Detect objects
//     let detected_objects = detector.detect_objects(path).await?;
//     
//     // Generate embeddings
//     let embeddings = embedder.generate_embeddings(path).await?;
//     
//     // Save to database
//     let mut conn = crate::database::establish_connection();
//     
//     // Save detected objects
//     for obj in detected_objects {
//         let new_object = NewObject {
//             photo_id,
//             label: obj.label,
//             confidence: obj.confidence,
//             bbox_x: obj.bbox.x,
//             bbox_y: obj.bbox.y,
//             bbox_width: obj.bbox.width,
//             bbox_height: obj.bbox.height,
//         };
//         
//         diesel::insert_into(objects::table)
//             .values(&new_object)
//             .execute(&mut conn)?;
//     }
//     
//     // Save embeddings (you'll need to add an embeddings table)
//     // For now, we'll skip this part as it requires additional database schema
//     
//     Ok(())
// }