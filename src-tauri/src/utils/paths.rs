//! Cross-platform path utilities for LunarVault
//! Provides system-agnostic directory creation and path management

use std::path::{Path, PathBuf};
use std::fs;
use anyhow::{Result, Context};
use dirs;

/// Application directory structure
pub struct AppPaths {
    pub app_dir: PathBuf,
    pub database_dir: PathBuf,
    pub media_dir: PathBuf,
    pub uploads_dir: PathBuf,
    pub thumbnails_dir: PathBuf,
    pub database_file: PathBuf,
}

impl AppPaths {
    /// Create new AppPaths instance with system-appropriate base directory
    pub fn new() -> Result<Self> {
        let app_dir = Self::get_app_directory()?;
        
        let database_dir = app_dir.join("Database");
        let media_dir = app_dir.join("Media");
        let uploads_dir = media_dir.join("Uploads");
        let thumbnails_dir = media_dir.join("Thumbnails");
        let database_file = database_dir.join("lunarvault.db");
        
        Ok(AppPaths {
            app_dir,
            database_dir,
            media_dir,
            uploads_dir,
            thumbnails_dir,
            database_file,
        })
    }
    
    /// Get the appropriate application directory for the current platform
    fn get_app_directory() -> Result<PathBuf> {
        // Use platform-appropriate data directory
        let base_dir = dirs::data_dir()
            .or_else(|| dirs::home_dir())
            .context("Failed to determine user data directory")?;
            
        Ok(base_dir.join("LunarVault"))
    }
    
    /// Create all necessary directories
    pub fn create_directories(&self) -> Result<()> {
        let dirs_to_create = [
            &self.app_dir,
            &self.database_dir,
            &self.media_dir,
            &self.uploads_dir,
            &self.thumbnails_dir,
        ];
        
        for dir in dirs_to_create {
            if !dir.exists() {
                fs::create_dir_all(dir)
                    .with_context(|| format!("Failed to create directory: {}", dir.display()))?;
                println!("📁 Created directory: {}", dir.display());
            }
        }
        
        Ok(())
    }
    
    /// Get the database URL for Diesel
    pub fn get_database_url(&self) -> String {
        format!("sqlite://{}", self.database_file.display())
    }
    
    /// Generate a unique filename for uploaded media
    pub fn generate_upload_path(&self, original_filename: &str, file_hash: &str) -> PathBuf {
        let extension = Path::new(original_filename)
            .extension()
            .and_then(|ext| ext.to_str())
            .unwrap_or("");
            
        let filename = if extension.is_empty() {
            file_hash.to_string()
        } else {
            format!("{}.{}", file_hash, extension)
        };
        
        self.uploads_dir.join(filename)
    }
    
    /// Generate thumbnail path for a given file hash
    pub fn generate_thumbnail_path(&self, file_hash: &str) -> PathBuf {
        let thumbnail_filename = format!("{}_thumb.webp", file_hash);
        self.thumbnails_dir.join(thumbnail_filename)
    }
    
    /// Convert absolute path to relative path from app directory
    pub fn to_relative_path(&self, absolute_path: &Path) -> Option<PathBuf> {
        absolute_path.strip_prefix(&self.app_dir).ok().map(|p| p.to_path_buf())
    }
    
    /// Convert relative path to absolute path from app directory
    pub fn to_absolute_path(&self, relative_path: &Path) -> PathBuf {
        self.app_dir.join(relative_path)
    }
    
    /// Check if a path is within the app directory (security check)
    pub fn is_safe_path(&self, path: &Path) -> bool {
        path.starts_with(&self.app_dir)
    }
    
    /// Get the uploads directory path
    pub fn get_uploads_dir(&self) -> &PathBuf {
        &self.uploads_dir
    }
    
    /// Get the thumbnails directory path
    pub fn get_thumbnails_dir(&self) -> &PathBuf {
        &self.thumbnails_dir
    }
}

/// Global instance for easy access
static mut APP_PATHS: Option<AppPaths> = None;
static INIT: std::sync::Once = std::sync::Once::new();

/// Initialize the global app paths instance
pub fn init_app_paths() -> Result<()> {
    use std::sync::atomic::{AtomicBool, Ordering};
    static INIT_SUCCESS: AtomicBool = AtomicBool::new(false);
    
    INIT.call_once(|| {
        match AppPaths::new() {
            Ok(paths) => {
                if let Err(e) = paths.create_directories() {
                    eprintln!("Failed to create directories: {}", e);
                    return;
                }
                println!("✅ Cross-platform paths initialized successfully");
                unsafe {
                    APP_PATHS = Some(paths);
                }
                INIT_SUCCESS.store(true, Ordering::SeqCst);
            }
            Err(e) => {
                eprintln!("Failed to initialize app paths: {}", e);
            }
        }
    });
    
    if INIT_SUCCESS.load(Ordering::SeqCst) {
        Ok(())
    } else {
        Err(anyhow::anyhow!("Failed to initialize app paths"))
    }
}

/// Get the global app paths instance
pub fn get_app_paths() -> Result<&'static AppPaths> {
    unsafe {
        APP_PATHS.as_ref().context("App paths not initialized. Call init_app_paths() first.")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;
    
    #[test]
    fn test_app_paths_creation() {
        let paths = AppPaths::new().unwrap();
        assert!(paths.app_dir.ends_with("LunarVault"));
        assert!(paths.database_file.ends_with("lunarvault.db"));
    }
    
    #[test]
    fn test_path_generation() {
        let paths = AppPaths::new().unwrap();
        let upload_path = paths.generate_upload_path("test.jpg", "abcd1234");
        assert!(upload_path.to_string_lossy().contains("abcd1234.jpg"));
        
        let thumb_path = paths.generate_thumbnail_path("abcd1234");
        assert!(thumb_path.to_string_lossy().contains("abcd1234_thumb.webp"));
    }
    
    #[test]
    fn test_relative_absolute_conversion() {
        let paths = AppPaths::new().unwrap();
        let rel_path = Path::new("Media/Uploads/test.jpg");
        let abs_path = paths.to_absolute_path(rel_path);
        let back_to_rel = paths.to_relative_path(&abs_path).unwrap();
        assert_eq!(rel_path, back_to_rel);
    }
}