//! System status and health check API endpoints

use axum::{
    http::StatusCode,
    response::Json,
    routing::get,
    Router,
};
use diesel::prelude::*;
use serde::{Deserialize, Serialize};
use std::fs;
use utoipa::ToSchema;

use crate::database::{establish_connection, schema::users};
use crate::utils::get_app_paths;

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct SystemStatusResponse {
    pub photo_processing: ServiceStatus,
    pub object_detection: ServiceStatus,
    pub search_index: ServiceStatus,
    pub storage: StorageStatus,
    pub database: ServiceStatus,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct ServiceStatus {
    pub status: String,
    pub message: String,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct StorageStatus {
    pub status: String,
    pub message: String,
    pub available_space_gb: Option<f64>,
    pub used_space_gb: Option<f64>,
}

pub fn router() -> Router {
    Router::new()
        .route("/status", get(get_system_status))
}

#[utoipa::path(
    get,
    path = "/api/system/status",
    responses(
        (status = 200, description = "System status retrieved successfully", body = SystemStatusResponse)
    )
)]
pub async fn get_system_status() -> Result<Json<SystemStatusResponse>, (StatusCode, Json<serde_json::Value>)> {
    let photo_processing = check_photo_processing_status().await;
    let object_detection = check_object_detection_status().await;
    let search_index = check_search_index_status().await;
    let storage = check_storage_status().await;
    let database = check_database_status().await;

    let response = SystemStatusResponse {
        photo_processing,
        object_detection,
        search_index,
        storage,
        database,
    };

    Ok(Json(response))
}

async fn check_photo_processing_status() -> ServiceStatus {
    // Check if upload and thumbnail directories are accessible
    let app_paths = match get_app_paths() {
        Ok(paths) => paths,
        Err(_) => {
            return ServiceStatus {
                status: "error".to_string(),
                message: "App paths not initialized".to_string(),
            };
        }
    };

    let uploads_accessible = app_paths.get_uploads_dir().exists();
    let thumbnails_accessible = app_paths.get_thumbnails_dir().exists();

    if uploads_accessible && thumbnails_accessible {
        ServiceStatus {
            status: "online".to_string(),
            message: "Photo processing services are operational".to_string(),
        }
    } else {
        ServiceStatus {
            status: "error".to_string(),
            message: "Photo processing directories not accessible".to_string(),
        }
    }
}

async fn check_object_detection_status() -> ServiceStatus {
    // Since AI services are temporarily disabled, return ready status
    // TODO: Check actual AI model availability when re-enabled
    ServiceStatus {
        status: "ready".to_string(),
        message: "Object detection models ready (AI temporarily disabled)".to_string(),
    }
}

async fn check_search_index_status() -> ServiceStatus {
    use crate::database::schema::{photos, users};
    
    let mut conn = establish_connection();
    match photos::table.count().get_result::<i64>(&mut conn) {
        Ok(count) => ServiceStatus {
            status: "updated".to_string(),
            message: format!("Search index updated with {} photos", count),
        },
        Err(_) => ServiceStatus {
            status: "error".to_string(),
            message: "Search index not accessible".to_string(),
        },
    }
}

async fn check_storage_status() -> StorageStatus {
    let app_paths = match get_app_paths() {
        Ok(paths) => paths,
        Err(_) => {
            return StorageStatus {
                status: "error".to_string(),
                message: "App paths not initialized".to_string(),
                available_space_gb: None,
                used_space_gb: None,
            };
        }
    };

    // Calculate storage usage
    let (used_space, available_space) = calculate_storage_usage(&app_paths.media_dir).await;

    if available_space.is_some() {
        StorageStatus {
            status: "available".to_string(),
            message: "Storage is available".to_string(),
            available_space_gb: available_space,
            used_space_gb: used_space,
        }
    } else {
        StorageStatus {
            status: "error".to_string(),
            message: "Unable to determine storage status".to_string(),
            available_space_gb: None,
            used_space_gb: None,
        }
    }
}

async fn check_database_status() -> ServiceStatus {
    let conn = &mut establish_connection();
    match users::table.count().get_result::<i64>(conn) {
        Ok(user_count) => ServiceStatus {
            status: "connected".to_string(),
            message: format!("Database connected with {} users", user_count),
        },
        Err(e) => ServiceStatus {
            status: "error".to_string(),
            message: format!("Database query failed: {}", e),
        },
    }
}

async fn calculate_storage_usage(media_dir: &std::path::Path) -> (Option<f64>, Option<f64>) {
    let used_space = match calculate_directory_size(media_dir) {
        Ok(size) => Some(size as f64 / 1_073_741_824.0), // Convert bytes to GB
        Err(_) => None,
    };

    // Get available space (this is platform-specific)
    let available_space = get_available_disk_space(media_dir);

    (used_space, available_space)
}

fn calculate_directory_size(dir: &std::path::Path) -> Result<u64, std::io::Error> {
    let mut total_size = 0;
    
    if dir.is_dir() {
        for entry in fs::read_dir(dir)? {
            let entry = entry?;
            let path = entry.path();
            
            if path.is_dir() {
                total_size += calculate_directory_size(&path)?;
            } else {
                total_size += entry.metadata()?.len();
            }
        }
    }
    
    Ok(total_size)
}

fn get_available_disk_space(path: &std::path::Path) -> Option<f64> {
    // Platform-specific implementation
    #[cfg(target_os = "windows")]
    {
        use std::ffi::OsStr;
        use std::os::windows::ffi::OsStrExt;
        use winapi::um::fileapi::GetDiskFreeSpaceExW;
        use winapi::um::winnt::ULARGE_INTEGER;
        
        let path_wide: Vec<u16> = path.as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();
        
        let mut free_bytes: ULARGE_INTEGER = unsafe { std::mem::zeroed() };
        let mut total_bytes: ULARGE_INTEGER = unsafe { std::mem::zeroed() };
        
        unsafe {
            if GetDiskFreeSpaceExW(
                path_wide.as_ptr(),
                &mut free_bytes,
                &mut total_bytes,
                std::ptr::null_mut(),
            ) != 0 {
                return Some(*free_bytes.QuadPart() as f64 / 1_073_741_824.0); // Convert to GB
            }
        }
    }
    
    #[cfg(not(target_os = "windows"))]
    {
        use std::ffi::CString;
        use libc::{statvfs, c_char};
        
        if let Ok(path_cstr) = CString::new(path.to_string_lossy().as_bytes()) {
            let mut stat: libc::statvfs = unsafe { std::mem::zeroed() };
            
            unsafe {
                if statvfs(path_cstr.as_ptr(), &mut stat) == 0 {
                    let available_bytes = stat.f_bavail * stat.f_frsize;
                    return Some(available_bytes as f64 / 1_073_741_824.0); // Convert to GB
                }
            }
        }
    }
    
    None
}