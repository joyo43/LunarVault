//! Authentication API endpoints

use axum::{
    extract::State,
    http::StatusCode,
    response::Json,
    routing::{post, Router},
};
use bcrypt::{hash, verify, DEFAULT_COST};
use diesel::prelude::*;
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use utoipa::ToSchema;

use crate::database::{
    models::{NewUser, User},
    schema::users,
    DbConnection,
};

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct RegisterRequest {
    pub username: String,
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct AuthResponse {
    pub token: String,
    pub user: UserResponse,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct UserResponse {
    pub id: i32,
    pub username: String,
    pub email: String,
    pub role: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: String,
    exp: usize,
}

pub type AuthState = Arc<AuthConfig>;

pub struct AuthConfig {
    pub jwt_secret: String,
}

pub fn router() -> Router<AuthState> {
    Router::new()
        .route("/register", post(register))
        .route("/login", post(login))
}

#[utoipa::path(
    post,
    path = "/api/auth/register",
    request_body = RegisterRequest,
    responses(
        (status = 201, description = "User registered successfully", body = AuthResponse),
        (status = 400, description = "Invalid request"),
        (status = 409, description = "User already exists")
    )
)]
pub async fn register(
    State(state): State<AuthState>,
    Json(payload): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<AuthResponse>), (StatusCode, Json<serde_json::Value>)> {
    let mut conn = crate::database::establish_connection();
    
    // Check if user already exists
    let existing_user = users::table
        .filter(users::username.eq(&payload.username))
        .or_filter(users::email.eq(&payload.email))
        .first::<User>(&mut conn)
        .optional();
    
    match existing_user {
        Ok(Some(_)) => {
            return Err((
                StatusCode::CONFLICT,
                Json(serde_json::json!({"error": "User already exists"})),
            ));
        }
        Ok(None) => {}
        Err(_) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Database error"})),
            ));
        }
    }
    
    // Hash password
    let password_hash = match hash(&payload.password, DEFAULT_COST) {
        Ok(hash) => hash,
        Err(_) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to hash password"})),
            ));
        }
    };
    
    // Create new user
    let username = payload.username.clone();
    let new_user = NewUser {
        username: payload.username,
        email: payload.email,
        password_hash,
        role: "user".to_string(),
    };
    
    diesel::insert_into(users::table)
        .values(&new_user)
        .execute(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to create user"})),
            )
        })?;
    
    let user = users::table
        .filter(users::username.eq(&username))
        .first::<User>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Failed to retrieve created user"})),
            )
        })?;
    
    // Generate JWT token
    let token = generate_jwt_token(&user.email, &state.jwt_secret)?;
    
    let response = AuthResponse {
        token,
        user: UserResponse {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
        },
    };
    
    Ok((StatusCode::CREATED, Json(response)))
}

#[utoipa::path(
    post,
    path = "/api/auth/login",
    request_body = LoginRequest,
    responses(
        (status = 200, description = "Login successful", body = AuthResponse),
        (status = 401, description = "Invalid credentials")
    )
)]
pub async fn login(
    State(state): State<AuthState>,
    Json(payload): Json<LoginRequest>,
) -> Result<(StatusCode, Json<AuthResponse>), (StatusCode, Json<serde_json::Value>)> {
    log::debug!("Login attempt for email: {}", payload.email);
    let mut conn = crate::database::establish_connection();
    
    // Find user by email
    let user = match users::table
        .filter(users::email.eq(&payload.email))
        .first::<User>(&mut conn)
        .optional()
    {
        Ok(Some(user)) => {
            log::debug!("User found: {} with role: {}", user.username, user.role);
            user
        },
        Ok(None) => {
            log::debug!("No user found with email: {}", payload.email);
            return Err((
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({"error": "Invalid credentials"})),
            ));
        }
        Err(e) => {
            log::error!("Database error during login: {}", e);
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": "Database error"})),
            ));
        }
    };
    
    // Verify password
    log::debug!("Verifying password for user: {}", user.username);
    let password_valid = verify(&payload.password, &user.password_hash).unwrap_or(false);
    log::debug!("Password verification result: {}", password_valid);
    
    if !password_valid {
        log::debug!("Password verification failed for user: {}", user.username);
        return Err((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({"error": "Invalid credentials"})),
        ));
    }
    
    // Generate JWT token
    let token = generate_jwt_token(&user.email, &state.jwt_secret)?;
    
    let response = AuthResponse {
        token,
        user: UserResponse {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
        },
    };
    
    Ok((StatusCode::OK, Json(response)))
}

fn generate_jwt_token(
    email: &str,
    secret: &str,
) -> Result<String, (StatusCode, Json<serde_json::Value>)> {
    let claims = Claims {
        sub: email.to_owned(),
        exp: (chrono::Utc::now() + chrono::Duration::hours(24)).timestamp() as usize,
    };
    
    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_ref()),
    )
    .map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({"error": "Failed to generate token"})),
        )
    })
}

pub fn validate_jwt_token(
    token: &str,
    secret: &str,
) -> Result<Claims, (StatusCode, Json<serde_json::Value>)> {
    let validation = Validation::default();
    
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_ref()),
        &validation,
    )
    .map(|token_data| token_data.claims)
    .map_err(|_| {
        (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({"error": "Invalid or expired token"})),
        )
    })
}

pub async fn get_user_from_token(
    token: &str,
    secret: &str,
) -> Result<User, (StatusCode, Json<serde_json::Value>)> {
    let claims = validate_jwt_token(token, secret)?;
    let mut conn = crate::database::establish_connection();
    
    users::table
        .filter(users::email.eq(&claims.sub))
        .first::<User>(&mut conn)
        .map_err(|_| {
            (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({"error": "User not found"})),
            )
        })
}