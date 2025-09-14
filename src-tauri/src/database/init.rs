use diesel::prelude::*;
use bcrypt::{hash, DEFAULT_COST};
use chrono::Utc;
use log::{info, warn, error};

use crate::database::{
    models::{NewUser, User},
    schema::users,
    establish_connection,
};

/// Initialize the database with default data if needed
/// This function should be called once when the application starts
pub fn initialize_database() -> Result<(), Box<dyn std::error::Error>> {
    info!("Initializing database...");
    
    let mut conn = establish_connection();
    
    // Check if admin user already exists
    match check_admin_exists(&mut conn) {
        Ok(true) => {
            info!("Admin user already exists, skipping initialization");
            return Ok(());
        }
        Ok(false) => {
            info!("No admin user found, creating default admin user");
        }
        Err(e) => {
            error!("Failed to check for existing admin user: {}", e);
            return Err(e.into());
        }
    }
    
    // Create default admin user
    create_default_admin(&mut conn)?;
    
    info!("Database initialization completed successfully");
    Ok(())
}

/// Check if an admin user already exists in the database
fn check_admin_exists(conn: &mut SqliteConnection) -> Result<bool, diesel::result::Error> {
    use crate::database::schema::users::dsl::*;
    
    let admin_count = users
        .filter(role.eq("admin"))
        .count()
        .get_result::<i64>(conn)?;
    
    Ok(admin_count > 0)
}

/// Create the default admin user with secure credentials
fn create_default_admin(conn: &mut SqliteConnection) -> Result<(), Box<dyn std::error::Error>> {
    const ADMIN_EMAIL: &str = "admin@lv.com";
    const ADMIN_PASSWORD: &str = "admin123";
    const ADMIN_USERNAME: &str = "admin";
    const ADMIN_ROLE: &str = "admin";
    
    // Hash the password securely
    let password_hash = hash(ADMIN_PASSWORD, DEFAULT_COST)
        .map_err(|e| {
            error!("Failed to hash admin password: {}", e);
            e
        })?;
    
    let new_admin = NewUser {
        username: ADMIN_USERNAME.to_string(),
        email: ADMIN_EMAIL.to_string(),
        password_hash,
        role: ADMIN_ROLE.to_string(),
    };
    
    // Insert the admin user
    diesel::insert_into(users::table)
        .values(&new_admin)
        .execute(conn)
        .map_err(|e| {
            error!("Failed to create default admin user: {}", e);
            e
        })?;
    
    info!("Default admin user created successfully with email: {}", ADMIN_EMAIL);
    warn!("SECURITY NOTICE: Default admin password is 'admin123'. Please change it immediately after first login!");
    
    Ok(())
}

/// Debug function to check and reset admin password if needed
pub fn debug_admin_password() -> Result<(), Box<dyn std::error::Error>> {
    info!("Debugging admin password...");
    
    let mut conn = establish_connection();
    
    // Get the admin user
    let admin_user = users::table
        .filter(users::email.eq("admin@lv.com"))
        .first::<User>(&mut conn)
        .optional()?;
    
    if let Some(user) = admin_user {
        info!("Found admin user: {} with email: {}", user.username, user.email);
        info!("Current password hash: {}", user.password_hash);
        
        // Test password verification
        let password_valid = bcrypt::verify("admin123", &user.password_hash).unwrap_or(false);
        info!("Password verification result: {}", password_valid);
        
        if !password_valid {
            warn!("Password verification failed, recreating admin user with correct hash");
            
            // Delete existing admin user
            diesel::delete(users::table.filter(users::email.eq("admin@lv.com")))
                .execute(&mut conn)?;
            
            // Create new admin user
            create_default_admin(&mut conn)?;
            info!("Admin user recreated successfully");
        }
    } else {
        warn!("No admin user found, creating one");
        create_default_admin(&mut conn)?;
    }
    
    Ok(())
}

/// Verify database integrity and perform any necessary migrations
pub fn verify_database_integrity() -> Result<(), Box<dyn std::error::Error>> {
    info!("Verifying database integrity...");
    
    let mut conn = establish_connection();
    
    // Test basic database connectivity
    let user_count = users::table
        .count()
        .get_result::<i64>(&mut conn)
        .map_err(|e| {
            error!("Database connectivity test failed: {}", e);
            e
        })?;
    
    info!("Database integrity check passed. Total users: {}", user_count);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::database::establish_test_connection;
    
    #[test]
    fn test_admin_creation() {
        let mut conn = establish_test_connection();
        
        // Ensure no admin exists initially
        assert!(!check_admin_exists(&mut conn).unwrap());
        
        // Create admin
        create_default_admin(&mut conn).unwrap();
        
        // Verify admin was created
        assert!(check_admin_exists(&mut conn).unwrap());
        
        // Verify admin details
        let admin = users::table
            .filter(users::email.eq("admin@lv.com"))
            .first::<User>(&mut conn)
            .unwrap();
        
        assert_eq!(admin.email, "admin@lv.com");
        assert_eq!(admin.username, "admin");
        assert_eq!(admin.role, "admin");
    }
    
    #[test]
    fn test_duplicate_admin_prevention() {
        let mut conn = establish_test_connection();
        
        // Create first admin
        create_default_admin(&mut conn).unwrap();
        
        // Attempt to create second admin should not fail
        // but should not create duplicate
        let result = initialize_database();
        assert!(result.is_ok());
        
        // Verify only one admin exists
        let admin_count = users::table
            .filter(users::role.eq("admin"))
            .count()
            .get_result::<i64>(&mut conn)
            .unwrap();
        
        assert_eq!(admin_count, 1);
    }
}