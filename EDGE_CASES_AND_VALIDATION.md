# LunarVault Edge Cases, Performance & Validation Documentation

## Overview

This document covers edge cases, performance expectations, validation rules, and special considerations for the LunarVault application. It serves as a comprehensive guide for handling exceptional scenarios and maintaining system reliability.

---

## Input Validation Rules

### 1. User Authentication Validation

#### Registration Validation

```typescript
// Frontend validation schema
interface RegisterValidation {
  username: {
    required: true;
    minLength: 3;
    maxLength: 50;
    pattern: /^[a-zA-Z0-9_-]+$/; // Alphanumeric, underscore, hyphen only
    blacklist: ['admin', 'root', 'system', 'api', 'null', 'undefined'];
  };
  email: {
    required: true;
    format: 'email';
    maxLength: 254; // RFC 5321 limit
    domainBlacklist: ['tempmail.com', '10minutemail.com']; // Disposable email domains
  };
  password: {
    required: true;
    minLength: 8;
    maxLength: 128;
    requireUppercase: true;
    requireLowercase: true;
    requireNumber: true;
    requireSpecialChar: true;
    blacklist: ['password', '12345678', 'qwerty123']; // Common passwords
  };
}
```

```rust
// Backend validation implementation
pub fn validate_registration(request: &RegisterRequest) -> Result<(), ValidationError> {
    // Username validation
    if request.username.len() < 3 || request.username.len() > 50 {
        return Err(ValidationError::new("Username must be 3-50 characters"));
    }
    
    if !request.username.chars().all(|c| c.is_alphanumeric() || c == '_' || c == '-') {
        return Err(ValidationError::new("Username contains invalid characters"));
    }
    
    let blacklisted_usernames = ["admin", "root", "system", "api", "null", "undefined"];
    if blacklisted_usernames.contains(&request.username.to_lowercase().as_str()) {
        return Err(ValidationError::new("Username is reserved"));
    }
    
    // Email validation
    if !is_valid_email(&request.email) {
        return Err(ValidationError::new("Invalid email format"));
    }
    
    if is_disposable_email(&request.email) {
        return Err(ValidationError::new("Disposable email addresses are not allowed"));
    }
    
    // Password validation
    validate_password_strength(&request.password)?;
    
    Ok(())
}

fn validate_password_strength(password: &str) -> Result<(), ValidationError> {
    if password.len() < 8 || password.len() > 128 {
        return Err(ValidationError::new("Password must be 8-128 characters"));
    }
    
    let has_upper = password.chars().any(|c| c.is_uppercase());
    let has_lower = password.chars().any(|c| c.is_lowercase());
    let has_digit = password.chars().any(|c| c.is_numeric());
    let has_special = password.chars().any(|c| "!@#$%^&*()_+-=[]{}|;:,.<>?".contains(c));
    
    if !has_upper || !has_lower || !has_digit || !has_special {
        return Err(ValidationError::new(
            "Password must contain uppercase, lowercase, number, and special character"
        ));
    }
    
    // Check against common passwords
    let common_passwords = [
        "password", "12345678", "qwerty123", "password123", 
        "admin123", "letmein", "welcome123"
    ];
    
    if common_passwords.contains(&password.to_lowercase().as_str()) {
        return Err(ValidationError::new("Password is too common"));
    }
    
    Ok(())
}
```

#### Login Rate Limiting

```rust
// Rate limiting for login attempts
use std::collections::HashMap;
use std::time::{Duration, Instant};
use std::sync::{Arc, Mutex};

#[derive(Clone)]
struct LoginAttempt {
    count: u32,
    last_attempt: Instant,
    locked_until: Option<Instant>,
}

lazy_static! {
    static ref LOGIN_ATTEMPTS: Arc<Mutex<HashMap<String, LoginAttempt>>> = 
        Arc::new(Mutex::new(HashMap::new()));
}

pub fn check_login_rate_limit(identifier: &str) -> Result<(), String> {
    let mut attempts = LOGIN_ATTEMPTS.lock().unwrap();
    let now = Instant::now();
    
    let attempt = attempts.entry(identifier.to_string()).or_insert(LoginAttempt {
        count: 0,
        last_attempt: now,
        locked_until: None,
    });
    
    // Check if account is locked
    if let Some(locked_until) = attempt.locked_until {
        if now < locked_until {
            let remaining = locked_until.duration_since(now);
            return Err(format!(
                "Account locked. Try again in {} minutes", 
                remaining.as_secs() / 60
            ));
        } else {
            // Lock expired, reset
            attempt.count = 0;
            attempt.locked_until = None;
        }
    }
    
    // Reset count if last attempt was more than 15 minutes ago
    if now.duration_since(attempt.last_attempt) > Duration::from_secs(900) {
        attempt.count = 0;
    }
    
    // Check rate limits
    match attempt.count {
        0..=4 => Ok(()), // Allow first 5 attempts
        5..=9 => {
            // Require 1 minute delay after 5 failed attempts
            if now.duration_since(attempt.last_attempt) < Duration::from_secs(60) {
                Err("Too many failed attempts. Wait 1 minute before trying again".to_string())
            } else {
                Ok(())
            }
        },
        _ => {
            // Lock account for 30 minutes after 10 failed attempts
            attempt.locked_until = Some(now + Duration::from_secs(1800));
            Err("Account locked for 30 minutes due to too many failed login attempts".to_string())
        }
    }
}

pub fn record_failed_login(identifier: &str) {
    let mut attempts = LOGIN_ATTEMPTS.lock().unwrap();
    let now = Instant::now();
    
    let attempt = attempts.entry(identifier.to_string()).or_insert(LoginAttempt {
        count: 0,
        last_attempt: now,
        locked_until: None,
    });
    
    attempt.count += 1;
    attempt.last_attempt = now;
}
```

### 2. File Upload Validation

#### File Type and Size Validation

```rust
// Comprehensive file validation
pub fn validate_uploaded_file(file: &UploadedFile) -> Result<(), String> {
    // File size validation (max 100MB)
    const MAX_FILE_SIZE: usize = 100 * 1024 * 1024;
    if file.data.len() > MAX_FILE_SIZE {
        return Err(format!(
            "File too large: {}MB (max 100MB)", 
            file.data.len() / (1024 * 1024)
        ));
    }
    
    // Minimum file size (1KB to prevent empty files)
    if file.data.len() < 1024 {
        return Err("File too small (minimum 1KB)".to_string());
    }
    
    // MIME type validation
    let allowed_types = [
        "image/jpeg", "image/png", "image/gif", 
        "image/webp", "image/bmp", "image/tiff", "image/svg+xml"
    ];
    
    if !allowed_types.contains(&file.content_type.as_str()) {
        return Err(format!("Unsupported file type: {}", file.content_type));
    }
    
    // File signature validation (magic bytes)
    validate_file_signature(&file.data, &file.content_type)?;
    
    // Filename validation
    validate_filename(&file.filename)?;
    
    // Image-specific validation
    if file.content_type.starts_with("image/") {
        validate_image_content(&file.data)?;
    }
    
    Ok(())
}

fn validate_file_signature(data: &[u8], mime_type: &str) -> Result<(), String> {
    if data.len() < 8 {
        return Err("File too small to validate signature".to_string());
    }
    
    let signature = &data[0..8];
    
    let valid = match mime_type {
        "image/jpeg" => {
            signature.starts_with(&[0xFF, 0xD8, 0xFF])
        },
        "image/png" => {
            signature.starts_with(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
        },
        "image/gif" => {
            signature.starts_with(b"GIF87a") || signature.starts_with(b"GIF89a")
        },
        "image/webp" => {
            data.len() >= 12 && 
            &data[0..4] == b"RIFF" && 
            &data[8..12] == b"WEBP"
        },
        "image/bmp" => {
            signature.starts_with(b"BM")
        },
        _ => true, // Allow other types for now
    };
    
    if !valid {
        return Err(format!("File signature doesn't match MIME type: {}", mime_type));
    }
    
    Ok(())
}

fn validate_filename(filename: &str) -> Result<(), String> {
    // Length validation
    if filename.len() > 255 {
        return Err("Filename too long (max 255 characters)".to_string());
    }
    
    if filename.is_empty() {
        return Err("Filename cannot be empty".to_string());
    }
    
    // Character validation
    let invalid_chars = ['<', '>', ':', '"', '|', '?', '*', '\0'];
    if filename.chars().any(|c| invalid_chars.contains(&c)) {
        return Err("Filename contains invalid characters".to_string());
    }
    
    // Reserved names (Windows)
    let reserved_names = [
        "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", 
        "COM5", "COM6", "COM7", "COM8", "COM9", "LPT1", "LPT2", 
        "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9"
    ];
    
    let name_without_ext = filename.split('.').next().unwrap_or("").to_uppercase();
    if reserved_names.contains(&name_without_ext.as_str()) {
        return Err("Filename uses reserved name".to_string());
    }
    
    Ok(())
}

fn validate_image_content(data: &[u8]) -> Result<(), String> {
    // Try to decode image to ensure it's valid
    match image::load_from_memory(data) {
        Ok(img) => {
            // Check image dimensions
            let (width, height) = img.dimensions();
            
            if width == 0 || height == 0 {
                return Err("Invalid image dimensions".to_string());
            }
            
            // Maximum resolution check (100MP)
            const MAX_PIXELS: u32 = 100_000_000;
            if width * height > MAX_PIXELS {
                return Err(format!(
                    "Image resolution too high: {}x{} (max 100MP)", 
                    width, height
                ));
            }
            
            // Minimum resolution check
            if width < 10 || height < 10 {
                return Err("Image resolution too low (minimum 10x10)".to_string());
            }
            
            Ok(())
        },
        Err(e) => Err(format!("Invalid image data: {}", e))
    }
}
```

#### Batch Upload Validation

```typescript
// Frontend batch upload validation
interface BatchUploadLimits {
  maxFiles: 100;
  maxTotalSize: 1024 * 1024 * 1024; // 1GB
  maxConcurrentUploads: 5;
}

const validateBatchUpload = (files: File[]): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Check file count
  if (files.length > BatchUploadLimits.maxFiles) {
    errors.push(`Too many files selected (max ${BatchUploadLimits.maxFiles})`);
  }
  
  // Check total size
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  if (totalSize > BatchUploadLimits.maxTotalSize) {
    errors.push(`Total size too large: ${formatFileSize(totalSize)} (max 1GB)`);
  }
  
  // Check for duplicates
  const filenames = new Set<string>();
  const duplicates: string[] = [];
  
  files.forEach(file => {
    if (filenames.has(file.name)) {
      duplicates.push(file.name);
    } else {
      filenames.add(file.name);
    }
  });
  
  if (duplicates.length > 0) {
    warnings.push(`Duplicate filenames detected: ${duplicates.join(', ')}`);
  }
  
  // Check individual file validation
  const invalidFiles: string[] = [];
  files.forEach(file => {
    const fileValidation = validateSingleFile(file);
    if (!fileValidation.isValid) {
      invalidFiles.push(`${file.name}: ${fileValidation.error}`);
    }
  });
  
  if (invalidFiles.length > 0) {
    errors.push(...invalidFiles);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};
```

---

## Edge Cases

### 1. Authentication Edge Cases

#### Concurrent Login Sessions

```rust
// Handle multiple login sessions for same user
pub struct SessionManager {
    active_sessions: Arc<Mutex<HashMap<i32, Vec<SessionInfo>>>>,
    max_sessions_per_user: usize,
}

#[derive(Clone)]
struct SessionInfo {
    token: String,
    created_at: DateTime<Utc>,
    last_activity: DateTime<Utc>,
    ip_address: String,
    user_agent: String,
}

impl SessionManager {
    pub fn new(max_sessions: usize) -> Self {
        Self {
            active_sessions: Arc::new(Mutex::new(HashMap::new())),
            max_sessions_per_user: max_sessions,
        }
    }
    
    pub fn create_session(
        &self, 
        user_id: i32, 
        token: String, 
        ip: String, 
        user_agent: String
    ) -> Result<(), String> {
        let mut sessions = self.active_sessions.lock().unwrap();
        let user_sessions = sessions.entry(user_id).or_insert_with(Vec::new);
        
        // Remove expired sessions
        let now = Utc::now();
        user_sessions.retain(|session| {
            now.signed_duration_since(session.last_activity).num_hours() < 24
        });
        
        // Check session limit
        if user_sessions.len() >= self.max_sessions_per_user {
            // Remove oldest session
            user_sessions.sort_by(|a, b| a.last_activity.cmp(&b.last_activity));
            user_sessions.remove(0);
        }
        
        // Add new session
        user_sessions.push(SessionInfo {
            token,
            created_at: now,
            last_activity: now,
            ip_address: ip,
            user_agent,
        });
        
        Ok(())
    }
    
    pub fn validate_session(&self, user_id: i32, token: &str) -> bool {
        let mut sessions = self.active_sessions.lock().unwrap();
        
        if let Some(user_sessions) = sessions.get_mut(&user_id) {
            if let Some(session) = user_sessions.iter_mut().find(|s| s.token == token) {
                // Update last activity
                session.last_activity = Utc::now();
                return true;
            }
        }
        
        false
    }
}
```

#### Token Expiration Handling

```typescript
// Frontend token refresh logic
const useTokenRefresh = () => {
  const dispatch = useAppDispatch();
  const token = useAppSelector(state => state.auth.token);
  
  useEffect(() => {
    if (!token) return;
    
    // Check token expiration
    const checkTokenExpiration = () => {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expirationTime = payload.exp * 1000;
        const currentTime = Date.now();
        const timeUntilExpiration = expirationTime - currentTime;
        
        // Refresh token 5 minutes before expiration
        if (timeUntilExpiration < 5 * 60 * 1000 && timeUntilExpiration > 0) {
          dispatch(refreshToken());
        } else if (timeUntilExpiration <= 0) {
          // Token expired, logout user
          dispatch(logout());
          showNotification('Session expired. Please log in again.', 'warning');
        }
      } catch (error) {
        console.error('Error checking token expiration:', error);
        dispatch(logout());
      }
    };
    
    // Check immediately and then every minute
    checkTokenExpiration();
    const interval = setInterval(checkTokenExpiration, 60000);
    
    return () => clearInterval(interval);
  }, [token, dispatch]);
};
```

### 2. File System Edge Cases

#### Disk Space Management

```rust
// Monitor and handle disk space issues
use std::fs;
use std::path::Path;

pub fn check_disk_space(path: &Path) -> Result<DiskSpaceInfo, std::io::Error> {
    let metadata = fs::metadata(path)?;
    
    // Get available disk space (platform-specific implementation)
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        let statvfs = unsafe {
            let mut statvfs: libc::statvfs = std::mem::zeroed();
            let path_cstr = std::ffi::CString::new(path.to_str().unwrap()).unwrap();
            libc::statvfs(path_cstr.as_ptr(), &mut statvfs);
            statvfs
        };
        
        let available_bytes = statvfs.f_bavail * statvfs.f_frsize;
        let total_bytes = statvfs.f_blocks * statvfs.f_frsize;
        
        Ok(DiskSpaceInfo {
            available: available_bytes,
            total: total_bytes,
            used: total_bytes - available_bytes,
        })
    }
    
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        use winapi::um::fileapi::GetDiskFreeSpaceExW;
        
        let path_wide: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
        let mut free_bytes = 0u64;
        let mut total_bytes = 0u64;
        
        unsafe {
            GetDiskFreeSpaceExW(
                path_wide.as_ptr(),
                &mut free_bytes,
                &mut total_bytes,
                std::ptr::null_mut(),
            );
        }
        
        Ok(DiskSpaceInfo {
            available: free_bytes,
            total: total_bytes,
            used: total_bytes - free_bytes,
        })
    }
}

pub struct DiskSpaceInfo {
    pub available: u64,
    pub total: u64,
    pub used: u64,
}

pub fn ensure_sufficient_space(required_bytes: u64, storage_path: &Path) -> Result<(), String> {
    let disk_info = check_disk_space(storage_path)
        .map_err(|e| format!("Failed to check disk space: {}", e))?;
    
    // Require at least 1GB free space after upload
    const MIN_FREE_SPACE: u64 = 1024 * 1024 * 1024;
    let required_total = required_bytes + MIN_FREE_SPACE;
    
    if disk_info.available < required_total {
        return Err(format!(
            "Insufficient disk space. Required: {}MB, Available: {}MB",
            required_total / (1024 * 1024),
            disk_info.available / (1024 * 1024)
        ));
    }
    
    // Warn if disk usage is above 90%
    let usage_percentage = (disk_info.used as f64 / disk_info.total as f64) * 100.0;
    if usage_percentage > 90.0 {
        eprintln!("Warning: Disk usage is {}%. Consider cleaning up old files.", usage_percentage);
    }
    
    Ok(())
}
```

#### File Corruption Detection

```rust
// Detect and handle corrupted files
pub fn verify_file_integrity(file_path: &Path, expected_hash: &str) -> Result<bool, String> {
    let file_data = std::fs::read(file_path)
        .map_err(|e| format!("Failed to read file: {}", e))?;
    
    let actual_hash = calculate_sha256(&file_data);
    
    if actual_hash != expected_hash {
        // File is corrupted, attempt recovery
        eprintln!("File corruption detected: {}", file_path.display());
        
        // Try to recover from backup if available
        let backup_path = file_path.with_extension("backup");
        if backup_path.exists() {
            std::fs::copy(&backup_path, file_path)
                .map_err(|e| format!("Failed to restore from backup: {}", e))?;
            
            // Verify restored file
            let restored_data = std::fs::read(file_path)
                .map_err(|e| format!("Failed to read restored file: {}", e))?;
            
            let restored_hash = calculate_sha256(&restored_data);
            if restored_hash == expected_hash {
                println!("File successfully restored from backup");
                return Ok(true);
            }
        }
        
        return Err("File is corrupted and cannot be recovered".to_string());
    }
    
    Ok(true)
}

// Periodic integrity check
pub async fn run_integrity_check(user_id: i32) -> Result<IntegrityReport, String> {
    let photos = get_user_photos(user_id)?;
    let mut report = IntegrityReport::new();
    
    for photo in photos {
        match verify_file_integrity(Path::new(&photo.file_path), &photo.file_hash) {
            Ok(true) => report.verified_count += 1,
            Ok(false) => {
                report.corrupted_files.push(photo.file_path.clone());
                report.corrupted_count += 1;
            },
            Err(e) => {
                report.error_files.push((photo.file_path.clone(), e));
                report.error_count += 1;
            }
        }
    }
    
    Ok(report)
}

pub struct IntegrityReport {
    pub verified_count: u32,
    pub corrupted_count: u32,
    pub error_count: u32,
    pub corrupted_files: Vec<String>,
    pub error_files: Vec<(String, String)>,
}
```

### 3. Database Edge Cases

#### Connection Pool Exhaustion

```rust
// Handle database connection pool issues
use diesel::r2d2::{ConnectionManager, Pool, PoolError};
use diesel::sqlite::SqliteConnection;
use std::time::Duration;

pub type DbPool = Pool<ConnectionManager<SqliteConnection>>;

pub fn create_connection_pool(database_url: &str) -> Result<DbPool, PoolError> {
    let manager = ConnectionManager::<SqliteConnection>::new(database_url);
    
    Pool::builder()
        .max_size(20) // Maximum connections
        .min_idle(Some(5)) // Minimum idle connections
        .connection_timeout(Duration::from_secs(30))
        .idle_timeout(Some(Duration::from_secs(600))) // 10 minutes
        .max_lifetime(Some(Duration::from_secs(1800))) // 30 minutes
        .test_on_check_out(true)
        .build(manager)
}

pub fn get_connection_with_retry(pool: &DbPool) -> Result<PooledConnection, String> {
    const MAX_RETRIES: u32 = 3;
    const RETRY_DELAY: Duration = Duration::from_millis(100);
    
    for attempt in 1..=MAX_RETRIES {
        match pool.get_timeout(Duration::from_secs(5)) {
            Ok(conn) => return Ok(conn),
            Err(e) => {
                eprintln!("Database connection attempt {} failed: {}", attempt, e);
                
                if attempt < MAX_RETRIES {
                    std::thread::sleep(RETRY_DELAY * attempt);
                } else {
                    return Err(format!("Failed to get database connection after {} attempts", MAX_RETRIES));
                }
            }
        }
    }
    
    unreachable!()
}
```

#### Database Lock Handling

```rust
// Handle SQLite database locks
use diesel::result::{Error as DieselError, DatabaseErrorKind};

pub fn execute_with_retry<F, R>(mut operation: F) -> Result<R, String>
where
    F: FnMut() -> Result<R, DieselError>,
{
    const MAX_RETRIES: u32 = 5;
    const BASE_DELAY: Duration = Duration::from_millis(50);
    
    for attempt in 1..=MAX_RETRIES {
        match operation() {
            Ok(result) => return Ok(result),
            Err(DieselError::DatabaseError(DatabaseErrorKind::SerializationFailure, _)) |
            Err(DieselError::DatabaseError(DatabaseErrorKind::ReadOnlyTransaction, _)) => {
                if attempt < MAX_RETRIES {
                    // Exponential backoff with jitter
                    let delay = BASE_DELAY * (2_u32.pow(attempt - 1));
                    let jitter = Duration::from_millis(rand::random::<u64>() % 50);
                    std::thread::sleep(delay + jitter);
                    continue;
                } else {
                    return Err("Database operation failed after retries".to_string());
                }
            },
            Err(e) => return Err(format!("Database error: {}", e)),
        }
    }
    
    unreachable!()
}
```

---

## Performance Expectations

### 1. Response Time Targets

```typescript
// Performance monitoring and alerting
interface PerformanceTargets {
  api: {
    authentication: 200; // ms
    photoUpload: 5000; // ms per photo
    photoList: 500; // ms
    search: 1000; // ms
    thumbnailGeneration: 2000; // ms
  };
  ui: {
    pageLoad: 2000; // ms
    componentRender: 100; // ms
    imageLoad: 1000; // ms
    searchResults: 800; // ms
  };
  database: {
    simpleQuery: 50; // ms
    complexQuery: 200; // ms
    bulkInsert: 1000; // ms
  };
}

const performanceMonitor = {
  measureApiCall: async <T>(operation: () => Promise<T>, endpoint: string): Promise<T> => {
    const startTime = performance.now();
    
    try {
      const result = await operation();
      const duration = performance.now() - startTime;
      
      // Log performance metrics
      console.log(`API ${endpoint}: ${duration.toFixed(2)}ms`);
      
      // Alert if exceeding targets
      const target = getPerformanceTarget(endpoint);
      if (duration > target) {
        console.warn(`Performance warning: ${endpoint} took ${duration.toFixed(2)}ms (target: ${target}ms)`);
        
        // Report to monitoring service
        reportPerformanceIssue(endpoint, duration, target);
      }
      
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      console.error(`API ${endpoint} failed after ${duration.toFixed(2)}ms:`, error);
      throw error;
    }
  },
  
  measureComponentRender: (componentName: string, renderFn: () => void) => {
    const startTime = performance.now();
    renderFn();
    const duration = performance.now() - startTime;
    
    if (duration > PerformanceTargets.ui.componentRender) {
      console.warn(`Slow component render: ${componentName} took ${duration.toFixed(2)}ms`);
    }
  }
};
```

### 2. Memory Usage Limits

```rust
// Memory usage monitoring and limits
use std::sync::atomic::{AtomicUsize, Ordering};

static MEMORY_USAGE: AtomicUsize = AtomicUsize::new(0);

pub struct MemoryTracker {
    max_memory_mb: usize,
    warning_threshold_mb: usize,
}

impl MemoryTracker {
    pub fn new(max_memory_mb: usize) -> Self {
        Self {
            max_memory_mb,
            warning_threshold_mb: (max_memory_mb as f64 * 0.8) as usize,
        }
    }
    
    pub fn allocate(&self, size_bytes: usize) -> Result<(), String> {
        let current_mb = MEMORY_USAGE.load(Ordering::Relaxed) / (1024 * 1024);
        let new_mb = current_mb + (size_bytes / (1024 * 1024));
        
        if new_mb > self.max_memory_mb {
            return Err(format!(
                "Memory limit exceeded: {}MB (max {}MB)", 
                new_mb, self.max_memory_mb
            ));
        }
        
        MEMORY_USAGE.fetch_add(size_bytes, Ordering::Relaxed);
        
        if new_mb > self.warning_threshold_mb {
            eprintln!("Memory warning: {}MB used ({}% of limit)", 
                new_mb, (new_mb * 100) / self.max_memory_mb);
        }
        
        Ok(())
    }
    
    pub fn deallocate(&self, size_bytes: usize) {
        MEMORY_USAGE.fetch_sub(size_bytes, Ordering::Relaxed);
    }
    
    pub fn get_usage_mb(&self) -> usize {
        MEMORY_USAGE.load(Ordering::Relaxed) / (1024 * 1024)
    }
}

// Image processing with memory limits
pub async fn process_image_with_limits(
    image_data: &[u8],
    memory_tracker: &MemoryTracker,
) -> Result<ProcessedImage, String> {
    // Estimate memory usage for image processing
    let estimated_memory = image_data.len() * 4; // Assume 4x expansion during processing
    
    memory_tracker.allocate(estimated_memory)?;
    
    let result = {
        // Process image in chunks to limit memory usage
        let image = image::load_from_memory(image_data)
            .map_err(|e| format!("Failed to load image: {}", e))?;
        
        // Resize if too large
        let (width, height) = image.dimensions();
        const MAX_DIMENSION: u32 = 4096;
        
        let processed_image = if width > MAX_DIMENSION || height > MAX_DIMENSION {
            let scale = (MAX_DIMENSION as f64 / width.max(height) as f64).min(1.0);
            let new_width = (width as f64 * scale) as u32;
            let new_height = (height as f64 * scale) as u32;
            
            image.resize(new_width, new_height, image::imageops::FilterType::Lanczos3)
        } else {
            image
        };
        
        ProcessedImage {
            data: processed_image.into_bytes(),
            width: processed_image.width(),
            height: processed_image.height(),
        }
    };
    
    memory_tracker.deallocate(estimated_memory);
    
    Ok(result)
}
```

### 3. Concurrent Operation Limits

```rust
// Limit concurrent operations to prevent resource exhaustion
use tokio::sync::Semaphore;
use std::sync::Arc;

pub struct ConcurrencyLimiter {
    upload_semaphore: Arc<Semaphore>,
    ai_processing_semaphore: Arc<Semaphore>,
    thumbnail_semaphore: Arc<Semaphore>,
}

impl ConcurrencyLimiter {
    pub fn new() -> Self {
        Self {
            upload_semaphore: Arc::new(Semaphore::new(5)), // Max 5 concurrent uploads
            ai_processing_semaphore: Arc::new(Semaphore::new(2)), // Max 2 AI processes
            thumbnail_semaphore: Arc::new(Semaphore::new(10)), // Max 10 thumbnail generations
        }
    }
    
    pub async fn process_upload<F, R>(&self, operation: F) -> Result<R, String>
    where
        F: Future<Output = Result<R, String>>,
    {
        let _permit = self.upload_semaphore.acquire().await
            .map_err(|_| "Failed to acquire upload permit".to_string())?;
        
        operation.await
    }
    
    pub async fn process_ai<F, R>(&self, operation: F) -> Result<R, String>
    where
        F: Future<Output = Result<R, String>>,
    {
        let _permit = self.ai_processing_semaphore.acquire().await
            .map_err(|_| "Failed to acquire AI processing permit".to_string())?;
        
        operation.await
    }
}
```

---

## Error Recovery Strategies

### 1. Graceful Degradation

```typescript
// Frontend graceful degradation
const useGracefulDegradation = () => {
  const [features, setFeatures] = useState({
    aiSearch: true,
    faceDetection: true,
    objectDetection: true,
    thumbnails: true,
    fullResolution: true,
  });
  
  const handleFeatureFailure = (feature: keyof typeof features, error: Error) => {
    console.warn(`Feature ${feature} failed, disabling:`, error);
    
    setFeatures(prev => ({ ...prev, [feature]: false }));
    
    // Show user-friendly message
    const messages = {
      aiSearch: 'AI search is temporarily unavailable. Using basic search.',
      faceDetection: 'Face detection is temporarily disabled.',
      objectDetection: 'Object detection is temporarily disabled.',
      thumbnails: 'Thumbnail generation is temporarily disabled.',
      fullResolution: 'High resolution images temporarily unavailable.',
    };
    
    showNotification(messages[feature], 'warning');
  };
  
  const retryFeature = async (feature: keyof typeof features) => {
    try {
      // Test feature availability
      await testFeature(feature);
      
      setFeatures(prev => ({ ...prev, [feature]: true }));
      showNotification(`${feature} is now available again.`, 'success');
    } catch (error) {
      console.log(`Feature ${feature} still unavailable:`, error);
    }
  };
  
  // Periodically retry failed features
  useEffect(() => {
    const interval = setInterval(() => {
      Object.entries(features).forEach(([feature, enabled]) => {
        if (!enabled) {
          retryFeature(feature as keyof typeof features);
        }
      });
    }, 60000); // Retry every minute
    
    return () => clearInterval(interval);
  }, [features]);
  
  return { features, handleFeatureFailure };
};
```

### 2. Data Recovery

```rust
// Automatic data recovery mechanisms
pub async fn recover_corrupted_data(user_id: i32) -> Result<RecoveryReport, String> {
    let mut report = RecoveryReport::new();
    
    // 1. Recover missing thumbnails
    let photos_without_thumbnails = find_photos_without_thumbnails(user_id)?;
    for photo in photos_without_thumbnails {
        match regenerate_thumbnail(&photo).await {
            Ok(_) => {
                report.thumbnails_recovered += 1;
                println!("Recovered thumbnail for photo {}", photo.id);
            },
            Err(e) => {
                report.thumbnail_failures.push((photo.id, e));
            }
        }
    }
    
    // 2. Recover missing AI data
    let photos_without_ai_data = find_photos_without_ai_data(user_id)?;
    for photo in photos_without_ai_data {
        match reprocess_ai_data(&photo).await {
            Ok(_) => {
                report.ai_data_recovered += 1;
                println!("Recovered AI data for photo {}", photo.id);
            },
            Err(e) => {
                report.ai_failures.push((photo.id, e));
            }
        }
    }
    
    // 3. Fix database inconsistencies
    match fix_database_inconsistencies(user_id) {
        Ok(fixed_count) => {
            report.database_fixes = fixed_count;
            println!("Fixed {} database inconsistencies", fixed_count);
        },
        Err(e) => {
            report.database_errors.push(e);
        }
    }
    
    Ok(report)
}

pub struct RecoveryReport {
    pub thumbnails_recovered: u32,
    pub ai_data_recovered: u32,
    pub database_fixes: u32,
    pub thumbnail_failures: Vec<(i32, String)>,
    pub ai_failures: Vec<(i32, String)>,
    pub database_errors: Vec<String>,
}
```

---

## Security Edge Cases

### 1. Path Traversal Prevention

```rust
// Prevent directory traversal attacks
use std::path::{Path, PathBuf};

pub fn sanitize_file_path(user_input: &str, base_dir: &Path) -> Result<PathBuf, String> {
    // Remove null bytes
    if user_input.contains('\0') {
        return Err("Path contains null bytes".to_string());
    }
    
    // Normalize path
    let path = Path::new(user_input);
    let mut safe_path = PathBuf::new();
    
    for component in path.components() {
        match component {
            std::path::Component::Normal(name) => {
                // Only allow normal path components
                safe_path.push(name);
            },
            std::path::Component::ParentDir => {
                return Err("Parent directory access not allowed".to_string());
            },
            std::path::Component::RootDir => {
                return Err("Absolute paths not allowed".to_string());
            },
            _ => {
                return Err("Invalid path component".to_string());
            }
        }
    }
    
    // Ensure path is within base directory
    let full_path = base_dir.join(&safe_path);
    let canonical_base = base_dir.canonicalize()
        .map_err(|_| "Invalid base directory".to_string())?;
    
    match full_path.canonicalize() {
        Ok(canonical_path) => {
            if canonical_path.starts_with(&canonical_base) {
                Ok(safe_path)
            } else {
                Err("Path outside allowed directory".to_string())
            }
        },
        Err(_) => {
            // Path doesn't exist yet, check parent
            if let Some(parent) = full_path.parent() {
                match parent.canonicalize() {
                    Ok(canonical_parent) => {
                        if canonical_parent.starts_with(&canonical_base) {
                            Ok(safe_path)
                        } else {
                            Err("Path outside allowed directory".to_string())
                        }
                    },
                    Err(_) => Err("Invalid path".to_string())
                }
            } else {
                Err("Invalid path".to_string())
            }
        }
    }
}
```

### 2. Resource Exhaustion Prevention

```rust
// Prevent resource exhaustion attacks
pub struct ResourceLimiter {
    max_requests_per_minute: u32,
    max_upload_size_mb: u32,
    max_concurrent_connections: u32,
    request_counts: Arc<Mutex<HashMap<String, (u32, Instant)>>>,
}

impl ResourceLimiter {
    pub fn check_rate_limit(&self, client_ip: &str) -> Result<(), String> {
        let mut counts = self.request_counts.lock().unwrap();
        let now = Instant::now();
        
        let (count, last_reset) = counts.entry(client_ip.to_string())
            .or_insert((0, now));
        
        // Reset counter if a minute has passed
        if now.duration_since(*last_reset) >= Duration::from_secs(60) {
            *count = 0;
            *last_reset = now;
        }
        
        if *count >= self.max_requests_per_minute {
            return Err("Rate limit exceeded".to_string());
        }
        
        *count += 1;
        Ok(())
    }
    
    pub fn validate_upload_size(&self, size_bytes: u64) -> Result<(), String> {
        let size_mb = size_bytes / (1024 * 1024);
        
        if size_mb > self.max_upload_size_mb as u64 {
            return Err(format!(
                "Upload too large: {}MB (max {}MB)",
                size_mb, self.max_upload_size_mb
            ));
        }
        
        Ok(())
    }
}
```

This comprehensive documentation covers the critical edge cases, performance expectations, and validation rules that ensure LunarVault operates reliably under various conditions and maintains security and performance standards.