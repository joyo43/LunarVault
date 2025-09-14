//! Database module containing schema, models, and connection management

pub mod models;
pub mod ai_models;
pub mod schema;
pub mod init;

// Re-export commonly used types
pub use models::*;
pub use ai_models::*;
// Schema tables are imported explicitly where needed

use diesel::prelude::*;
use diesel::sqlite::SqliteConnection;
use std::env;
use crate::utils::get_app_paths;

pub type DbConnection = SqliteConnection;

pub fn establish_connection() -> SqliteConnection {
    let database_url = env::var("DATABASE_URL")
        .unwrap_or_else(|_| {
            // Use cross-platform path if DATABASE_URL is not set
            match get_app_paths() {
                Ok(paths) => paths.get_database_url(),
                Err(_) => "lunarvault.db".to_string(), // Fallback
            }
        });
    
    SqliteConnection::establish(&database_url)
        .unwrap_or_else(|_| panic!("Error connecting to {}", database_url))
}

pub fn init_database() {
    use diesel_migrations::{embed_migrations, EmbeddedMigrations, MigrationHarness};
    
    const MIGRATIONS: EmbeddedMigrations = embed_migrations!("migrations");
    
    let mut connection = establish_connection();
    connection.run_pending_migrations(MIGRATIONS)
        .expect("Failed to run database migrations");
}

/// Initialize database with default data (admin user, etc.)
pub fn initialize_default_data() -> Result<(), Box<dyn std::error::Error>> {
    init::initialize_database()
}

/// Verify database integrity
pub fn verify_integrity() -> Result<(), Box<dyn std::error::Error>> {
    init::verify_database_integrity()
}

#[cfg(test)]
pub fn establish_test_connection() -> SqliteConnection {
    SqliteConnection::establish(":memory:")
        .expect("Failed to create in-memory test database")
}