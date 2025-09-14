//! Database models for all tables

use diesel::prelude::*;
use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;
use utoipa::ToSchema;

use super::schema::{users, photos, objects, faces, photo_embeddings};

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone, ToSchema)]
#[diesel(table_name = users)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct User {
    pub id: i32,
    pub username: String,
    pub email: String,
    pub password_hash: String,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
    pub role: String,
}

#[derive(Insertable, Deserialize, ToSchema)]
#[diesel(table_name = users)]
pub struct NewUser {
    pub username: String,
    pub email: String,
    pub password_hash: String,
    pub role: String,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, ToSchema)]
#[diesel(table_name = photos)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct Photo {
    pub id: i32,
    pub user_id: i32,
    pub filename: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub file_hash: String,
    pub file_size: i64,
    pub mime_type: String,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub taken_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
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

#[derive(Insertable, Deserialize, ToSchema)]
#[diesel(table_name = photos)]
pub struct NewPhoto {
    pub user_id: i32,
    pub filename: String,
    pub file_path: String,
    pub thumbnail_path: Option<String>,
    pub file_hash: String,
    pub file_size: i64,
    pub mime_type: String,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub taken_at: Option<NaiveDateTime>,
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

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, ToSchema)]
#[diesel(table_name = objects)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct Object {
    pub id: i32,
    pub photo_id: i32,
    pub label: String,
    pub confidence: f32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Deserialize, ToSchema)]
#[diesel(table_name = objects)]
pub struct NewObject {
    pub photo_id: i32,
    pub label: String,
    pub confidence: f32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, ToSchema)]
#[diesel(table_name = faces)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct Face {
    pub id: i32,
    pub photo_id: i32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub embedding: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Deserialize, ToSchema)]
#[diesel(table_name = faces)]
pub struct NewFace {
    pub photo_id: i32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub embedding: Option<String>,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, ToSchema)]
#[diesel(table_name = photo_embeddings)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct PhotoEmbedding {
    pub id: i32,
    pub photo_id: i32,
    pub embedding: String,
    pub model_name: String,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Deserialize, ToSchema)]
#[diesel(table_name = photo_embeddings)]
pub struct NewPhotoEmbedding {
    pub photo_id: i32,
    pub embedding: String,
    pub model_name: String,
}