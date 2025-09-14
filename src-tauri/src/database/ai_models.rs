//! Database models for AI-related tables

use diesel::prelude::*;
use serde::{Deserialize, Serialize};
use chrono::NaiveDateTime;

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::people)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct Person {
    pub id: i32,
    pub name: Option<String>,
    pub representative_face_id: Option<i32>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::people)]
pub struct NewPerson {
    pub name: Option<String>,
    pub representative_face_id: Option<i32>,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::faces)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct Face {
    pub id: i32,
    pub photo_id: i32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub embedding: Option<String>,
    pub person_id: Option<i32>,
    pub model_version: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::faces)]
pub struct NewFace {
    pub photo_id: i32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub embedding: Option<String>,
    pub person_id: Option<i32>,
    pub model_version: Option<String>,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::objects)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct DetectedObject {
    pub id: i32,
    pub photo_id: i32,
    pub label: String,
    pub confidence: f32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub model_version: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::objects)]
pub struct NewDetectedObject {
    pub photo_id: i32,
    pub label: String,
    pub confidence: f32,
    pub bbox_x: f32,
    pub bbox_y: f32,
    pub bbox_width: f32,
    pub bbox_height: f32,
    pub model_version: Option<String>,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::photo_embeddings)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct PhotoEmbedding {
    pub id: i32,
    pub photo_id: i32,
    pub embedding: String,
    pub model_name: String,
    pub model_version: Option<String>,
    pub created_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::photo_embeddings)]
pub struct NewPhotoEmbedding {
    pub photo_id: i32,
    pub embedding: String,
    pub model_name: String,
    pub model_version: Option<String>,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::smart_albums)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct SmartAlbum {
    pub id: i32,
    pub user_id: i32,
    pub name: String,
    pub description: Option<String>,
    pub query_type: String,
    pub query_params: String,
    pub auto_update: bool,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::smart_albums)]
pub struct NewSmartAlbum {
    pub user_id: i32,
    pub name: String,
    pub description: Option<String>,
    pub query_type: String,
    pub query_params: String,
    pub auto_update: bool,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::smart_album_photos)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct SmartAlbumPhoto {
    pub id: i32,
    pub smart_album_id: i32,
    pub photo_id: i32,
    pub added_at: NaiveDateTime,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::smart_album_photos)]
pub struct NewSmartAlbumPhoto {
    pub smart_album_id: i32,
    pub photo_id: i32,
}

#[derive(Queryable, Selectable, Serialize, Deserialize, Debug, Clone)]
#[diesel(table_name = crate::database::schema::ai_processing_queue)]
#[diesel(check_for_backend(diesel::sqlite::Sqlite))]
pub struct AIProcessingTask {
    pub id: i32,
    pub photo_id: i32,
    pub processing_type: String,
    pub status: String,
    pub priority: i32,
    pub attempts: i32,
    pub error_message: Option<String>,
    pub created_at: NaiveDateTime,
    pub started_at: Option<NaiveDateTime>,
    pub completed_at: Option<NaiveDateTime>,
}

#[derive(Insertable, Serialize, Deserialize, Debug)]
#[diesel(table_name = crate::database::schema::ai_processing_queue)]
pub struct NewAIProcessingTask {
    pub photo_id: i32,
    pub processing_type: String,
    pub priority: Option<i32>,
}

// Enums for type safety
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProcessingType {
    Full,
    Objects,
    Faces,
    Embeddings,
}

impl ToString for ProcessingType {
    fn to_string(&self) -> String {
        match self {
            ProcessingType::Full => "full".to_string(),
            ProcessingType::Objects => "objects".to_string(),
            ProcessingType::Faces => "faces".to_string(),
            ProcessingType::Embeddings => "embeddings".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProcessingStatus {
    Pending,
    Processing,
    Completed,
    Failed,
}

impl ToString for ProcessingStatus {
    fn to_string(&self) -> String {
        match self {
            ProcessingStatus::Pending => "pending".to_string(),
            ProcessingStatus::Processing => "processing".to_string(),
            ProcessingStatus::Completed => "completed".to_string(),
            ProcessingStatus::Failed => "failed".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum QueryType {
    Object,
    Person,
    Semantic,
}

impl ToString for QueryType {
    fn to_string(&self) -> String {
        match self {
            QueryType::Object => "object".to_string(),
            QueryType::Person => "person".to_string(),
            QueryType::Semantic => "semantic".to_string(),
        }
    }
}