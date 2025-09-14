//! LunarVault - Self-hosted photo management platform

mod api;
mod database;
pub mod metadata;
pub mod utils;
// mod ai; // Temporarily disabled due to compilation issues

use std::sync::Arc;
use std::net::SocketAddr;
use tokio::task;
// use ai::{ObjectDetector, ClipEmbedder}; // Temporarily disabled

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
async fn extract_photo_metadata(file_path: String) -> Result<metadata::PhotoMetadata, String> {
    metadata::extract_metadata(&file_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn extract_basic_photo_metadata(file_path: String) -> Result<metadata::PhotoMetadata, String> {
    metadata::extract_basic_metadata(&file_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_metadata_support(file_path: String) -> bool {
    metadata::has_metadata(&file_path)
}



#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize logging
    env_logger::init();
    
    // Initialize environment variables
    dotenv::dotenv().ok();
    
    // Initialize cross-platform paths
    if let Err(e) = utils::init_app_paths() {
        eprintln!("Error: Failed to initialize app paths: {}", e);
        std::process::exit(1);
    }
    
    // Initialize database and run migrations
    database::init_database();
    
    // Initialize default data (admin user, etc.)
    if let Err(e) = database::initialize_default_data() {
        eprintln!("Warning: Failed to initialize default data: {}", e);
    }
    
    // Debug admin password
    if let Err(e) = database::init::debug_admin_password() {
        eprintln!("Warning: Failed to debug admin password: {}", e);
    }
    
    // Verify database integrity
    if let Err(e) = database::verify_integrity() {
        eprintln!("Warning: Database integrity check failed: {}", e);
    }
    
    // Start Tauri application with async setup
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet, 
            extract_photo_metadata,
            extract_basic_photo_metadata,
            check_metadata_support
        ])
        .setup(|_app| {
            // Start the web server in a separate thread with its own Tokio runtime
            std::thread::spawn(|| {
                let rt = tokio::runtime::Runtime::new().unwrap();
                rt.block_on(async {
                    start_web_server().await;
                });
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

async fn start_web_server() {
    // AI services temporarily disabled due to compilation issues
    // let (object_detector, clip_embedder) = match ai::init_ai_services() {
    //     Ok((detector, embedder)) => {
    //         println!("✅ AI services initialized successfully");
    //         (Arc::new(detector), Arc::new(embedder))
    //     }
    //     Err(e) => {
    //         eprintln!("⚠️  Failed to initialize AI services: {}. Continuing without AI features.", e);
    //         // Create dummy services or handle gracefully
    //         return;
    //     }
    // };
    
    // Configuration
    let auth_config = Arc::new(api::auth::AuthConfig {
        jwt_secret: std::env::var("JWT_SECRET")
            .unwrap_or_else(|_| "your-secret-key".to_string()),
    });
    
    let photos_config = Arc::new(api::photos::PhotosConfig {
        upload_dir: std::env::var("UPLOAD_DIR")
            .unwrap_or_else(|_| "uploads".to_string()),
        thumbnail_dir: std::env::var("THUMBNAIL_DIR")
            .unwrap_or_else(|_| "thumbnails".to_string()),
    });
    // 
    // let search_config = Arc::new(api::search::SearchConfig {
    //     clip_embedder,
    // });
    
    let search_config = Arc::new(api::search::SearchConfig {});
    
    // Create individual routers with their states
    let auth_router = api::create_auth_router().with_state(auth_config.clone());
    let photos_router = api::create_photos_router()
        .layer(axum::middleware::from_fn_with_state(
            auth_config.clone(),
            api::middleware::auth_middleware,
        ));
    let search_router = api::create_search_router().with_state(search_config);
    let system_router = api::create_system_router();
    
    // Create the main router and nest the sub-routers
    let app = api::create_router()
        .nest("/api/auth", auth_router)
        .nest("/api/photos", photos_router)
        .nest("/api/search", search_router)
        .nest("/api/system", system_router)
        .layer(tower_http::cors::CorsLayer::permissive());
    
    // Start server
    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    println!("🚀 LunarVault API server starting on http://{}", addr);
    println!("📚 API Documentation available at http://{}/swagger-ui", addr);
    
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
