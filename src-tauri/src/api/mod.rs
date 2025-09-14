//! API module containing all REST endpoints

pub mod auth;
pub mod middleware;
pub mod photos;
pub mod search;
pub mod system;

use axum::{Router, routing::get};
use std::sync::Arc;
use tower_http::cors::CorsLayer;
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;

#[derive(OpenApi)]
#[openapi(
    paths(
        auth::register,
        auth::login,
        photos::upload_photo,
        photos::get_photos,
        photos::get_photo_by_id,
        photos::get_photo_thumbnail,
        photos::delete_photo,
        search::search_photos,
        search::search_by_objects,
        system::get_system_status
    ),
    components(schemas(
        auth::RegisterRequest,
        auth::LoginRequest,
        auth::AuthResponse,
        photos::PhotoResponse,
        photos::PhotosListResponse,
        search::SearchRequest,
        search::SearchResponse,
        system::SystemStatusResponse,
        system::ServiceStatus,
        system::StorageStatus
    ))
)]
struct ApiDoc;

pub fn create_router() -> Router {
    Router::new()
        .route("/", get(|| async { "LunarVault API v1.0" }))
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", ApiDoc::openapi()))
        .layer(CorsLayer::permissive())
}

pub fn create_auth_router() -> Router<auth::AuthState> {
    auth::router()
}

pub fn create_photos_router() -> Router {
    photos::router()
}
pub fn create_search_router() -> Router<search::SearchState> {
    search::router()
}

pub fn create_system_router() -> Router {
    system::router()
}