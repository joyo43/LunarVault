//! Search API endpoints

use axum::{
    extract::{Query, State},
    http::StatusCode,
    response::Json,
    routing::{get, Router},
};
use diesel::prelude::*;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use utoipa::{ToSchema, IntoParams};

use crate::database::{
    models::{Photo, Object},
    schema::{photos, objects},
    DbConnection,
};
use crate::api::photos::PhotoResponse;
// use crate::ai::{ClipEmbedder, clip_embeddings::search_similar_photos}; // Temporarily disabled

#[derive(Debug, Deserialize, ToSchema, IntoParams)]
pub struct SearchRequest {
    pub query: String,
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SearchResponse {
    pub photos: Vec<PhotoResponse>,
    pub total: i64,
    pub page: i64,
    pub limit: i64,
    pub query: String,
}

pub type SearchState = Arc<SearchConfig>;

pub struct SearchConfig {
    // AI features temporarily disabled
}

pub fn router() -> Router<SearchState> {
    Router::new()
        .route("/", get(search_photos))
        .route("/objects", get(search_by_objects))
}

#[utoipa::path(
    get,
    path = "/api/search",
    params(SearchRequest),
    responses(
        (status = 200, description = "Search results", body = SearchResponse)
    )
)]
pub async fn search_photos(
    Query(params): Query<SearchRequest>,
    State(_state): State<SearchState>,
) -> Result<Json<SearchResponse>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    // TODO: Extract user_id from JWT token
    let user_id = 1; // Placeholder
    
    let page = params.page.unwrap_or(1).max(1);
    let limit = params.limit.unwrap_or(20).min(100).max(1);
    let offset = (page - 1) * limit;
    
    // For now, search by filename. Later, implement CLIP-based semantic search
    let search_term = format!("%{}%", params.query);
    
    let photos: Vec<Photo> = photos::table
        .filter(photos::user_id.eq(user_id))
        .filter(photos::filename.like(&search_term))
        .order(photos::created_at.desc())
        .limit(limit)
        .offset(offset)
        .load(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to search photos"})),
            )
        })?;
    
    let total: i64 = photos::table
        .filter(photos::user_id.eq(user_id))
        .filter(photos::filename.like(&search_term))
        .count()
        .get_result(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to count search results"})),
            )
        })?;
    
    let response = SearchResponse {
        photos: photos.into_iter().map(photo_to_response).collect(),
        total,
        page,
        limit,
        query: params.query,
    };
    
    Ok(Json(response))
}

#[utoipa::path(
    get,
    path = "/api/search/objects",
    params(SearchRequest),
    responses(
        (status = 200, description = "Object search results", body = SearchResponse)
    )
)]
pub async fn search_by_objects(
    Query(params): Query<SearchRequest>,
    State(_state): State<SearchState>,
) -> Result<Json<SearchResponse>, (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    // TODO: Extract user_id from JWT token
    let user_id = 1; // Placeholder
    
    let page = params.page.unwrap_or(1).max(1);
    let limit = params.limit.unwrap_or(20).min(100).max(1);
    let offset = (page - 1) * limit;
    
    // Search for photos containing specific objects
    let search_term = format!("%{}%", params.query.to_lowercase());
    
    let photos: Vec<Photo> = photos::table
        .inner_join(objects::table.on(photos::id.eq(objects::photo_id)))
        .filter(photos::user_id.eq(user_id))
        .filter(objects::label.like(&search_term))
        .select(Photo::as_select())
        .distinct()
        .order(photos::created_at.desc())
        .limit(limit)
        .offset(offset)
        .load(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to search photos by objects"})),
            )
        })?;
    
    let total: i64 = photos::table
        .inner_join(objects::table.on(photos::id.eq(objects::photo_id)))
        .filter(photos::user_id.eq(user_id))
        .filter(objects::label.like(&search_term))
        .select(photos::id)
        .distinct()
        .count()
        .get_result(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to count object search results"})),
            )
        })?;
    
    let response = SearchResponse {
        photos: photos.into_iter().map(photo_to_response).collect(),
        total,
        page,
        limit,
        query: params.query,
    };
    
    Ok(Json(response))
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