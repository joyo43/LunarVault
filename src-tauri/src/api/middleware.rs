//! Authentication middleware for protected endpoints

use axum::{
    extract::{Request, State},
    http::{HeaderMap, StatusCode},
    middleware::Next,
    response::{Json, Response},
};
use std::sync::Arc;

use crate::api::auth::{get_user_from_token, AuthConfig};
use crate::database::models::User;

/// Extract JWT token from Authorization header
fn extract_token_from_header(headers: &HeaderMap) -> Option<&str> {
    headers
        .get("authorization")
        .and_then(|auth_header| auth_header.to_str().ok())
        .and_then(|auth_str| {
            if auth_str.starts_with("Bearer ") {
                Some(&auth_str[7..]) // Remove "Bearer " prefix
            } else {
                None
            }
        })
}

/// Authentication middleware that validates JWT tokens
pub async fn auth_middleware(
    State(auth_config): State<Arc<AuthConfig>>,
    mut request: Request,
    next: Next,
) -> Result<Response, (StatusCode, Json<serde_json::Value>)> {
    let headers = request.headers();
    
    // Extract token from Authorization header
    let token = extract_token_from_header(headers)
        .ok_or_else(|| {
            (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({"error": "Missing or invalid Authorization header"})),
            )
        })?;
    
    // Validate token and get user
    let user = get_user_from_token(token, &auth_config.jwt_secret).await?;
    
    // Add user to request extensions for use in handlers
    request.extensions_mut().insert(user);
    
    Ok(next.run(request).await)
}

/// Extract authenticated user from request extensions
pub fn get_current_user(request: &Request) -> Option<&User> {
    request.extensions().get::<User>()
}