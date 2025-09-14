# LunarVault Data Flow Documentation

## Overview

This document explains the complete data flow between the React frontend and Rust backend, including business logic implementation, state management patterns, and API integration strategies.

**Architecture Pattern:** Redux + RTK Query → Tauri Commands → Axum REST API → Diesel ORM → SQLite Database

---

## Core Data Flow Architecture

### 1. Request Flow Pattern

```
UI Component → Redux Action → Async Thunk → Tauri Command → Axum Handler → Database → Response Chain
```

#### Detailed Flow:

1. **UI Interaction:** User clicks button/submits form
2. **Redux Dispatch:** Component dispatches async thunk action
3. **Tauri Bridge:** Frontend calls Tauri command via `invoke()`
4. **Rust Handler:** Tauri command processes request
5. **API Router:** Axum routes request to appropriate handler
6. **Business Logic:** Handler executes business rules
7. **Database Query:** Diesel ORM executes SQL operations
8. **Response Chain:** Data flows back through the same path
9. **State Update:** Redux store updates with new data
10. **UI Re-render:** React components re-render with updated state

---

## Authentication Flow

### Registration Process

```typescript
// Frontend: Registration Form Submission
const handleRegister = async (formData: RegisterRequest) => {
  try {
    // 1. Dispatch Redux action
    const result = await dispatch(registerUser(formData)).unwrap();
    
    // 2. Store JWT token
    localStorage.setItem('auth_token', result.token);
    
    // 3. Update auth state
    dispatch(setAuthToken(result.token));
    
    // 4. Navigate to dashboard
    navigate('/dashboard');
  } catch (error) {
    // Handle registration errors
    setError(error.message);
  }
};
```

```rust
// Backend: Registration Handler
#[tauri::command]
pub async fn register_user(
    state: tauri::State<'_, AuthConfig>,
    request: RegisterRequest,
) -> Result<AuthResponse, String> {
    // 1. Validate input data
    if request.username.len() < 3 {
        return Err("Username must be at least 3 characters".to_string());
    }
    
    // 2. Check if user already exists
    let existing_user = users::table
        .filter(users::username.eq(&request.username))
        .first::<User>(&mut get_connection())
        .optional()
        .map_err(|e| format!("Database error: {}", e))?;
    
    if existing_user.is_some() {
        return Err("Username already exists".to_string());
    }
    
    // 3. Hash password
    let password_hash = bcrypt::hash(&request.password, bcrypt::DEFAULT_COST)
        .map_err(|e| format!("Password hashing error: {}", e))?;
    
    // 4. Create new user
    let new_user = NewUser {
        username: &request.username,
        email: &request.email,
        password_hash: &password_hash,
    };
    
    let user = diesel::insert_into(users::table)
        .values(&new_user)
        .get_result::<User>(&mut get_connection())
        .map_err(|e| format!("Failed to create user: {}", e))?;
    
    // 5. Generate JWT token
    let token = generate_jwt_token(user.id, &state.jwt_secret)?;
    
    // 6. Return response
    Ok(AuthResponse {
        token,
        user: UserResponse {
            id: user.id,
            username: user.username,
            email: user.email,
            created_at: user.created_at,
        },
    })
}
```

### Business Logic:

1. **Input Validation:** Username length, email format, password strength
2. **Uniqueness Check:** Prevent duplicate usernames/emails
3. **Security:** Password hashing with bcrypt
4. **Token Generation:** JWT with user ID and expiration
5. **Response Formation:** Sanitized user data (no password hash)

---

## Photo Management Flow

### Photo Upload Process

```typescript
// Frontend: File Upload with Progress
const uploadPhotos = async (files: File[]) => {
  const formData = new FormData();
  
  // 1. Prepare files for upload
  files.forEach((file, index) => {
    formData.append(`photos`, file);
  });
  
  // 2. Dispatch upload action with progress tracking
  try {
    const result = await dispatch(uploadPhoto({
      files: formData,
      onProgress: (progress) => {
        setUploadProgress(progress);
      }
    })).unwrap();
    
    // 3. Update photo grid
    dispatch(fetchPhotos());
    
    // 4. Show success message
    showNotification('Photos uploaded successfully!');
  } catch (error) {
    showNotification(`Upload failed: ${error.message}`, 'error');
  }
};
```

```rust
// Backend: Photo Upload Handler
#[tauri::command]
pub async fn upload_photos(
    files: Vec<UploadedFile>,
    user_id: i32,
) -> Result<Vec<PhotoResponse>, String> {
    let mut uploaded_photos = Vec::new();
    
    for file in files {
        // 1. Validate file type
        if !is_supported_image_type(&file.content_type) {
            return Err(format!("Unsupported file type: {}", file.content_type));
        }
        
        // 2. Calculate file hash for deduplication
        let file_hash = calculate_sha256(&file.data);
        
        // 3. Check for existing photo with same hash
        let existing_photo = photos::table
            .filter(photos::file_hash.eq(&file_hash))
            .filter(photos::user_id.eq(user_id))
            .first::<Photo>(&mut get_connection())
            .optional()
            .map_err(|e| format!("Database error: {}", e))?;
        
        if let Some(existing) = existing_photo {
            // Skip duplicate, return existing photo
            uploaded_photos.push(photo_to_response(&existing));
            continue;
        }
        
        // 4. Generate unique filename
        let file_extension = Path::new(&file.filename)
            .extension()
            .and_then(|ext| ext.to_str())
            .unwrap_or("jpg");
        
        let unique_filename = format!(
            "{}_{}.{}",
            Uuid::new_v4(),
            chrono::Utc::now().timestamp(),
            file_extension
        );
        
        // 5. Save file to disk
        let photos_dir = get_photos_directory(user_id)?;
        let file_path = photos_dir.join(&unique_filename);
        
        tokio::fs::write(&file_path, &file.data)
            .await
            .map_err(|e| format!("Failed to save file: {}", e))?;
        
        // 6. Generate thumbnail
        let thumbnail_path = generate_thumbnail(&file_path, &photos_dir).await?;
        
        // 7. Extract image metadata
        let (width, height) = get_image_dimensions(&file_path)?;
        
        // 8. Create database record
        let new_photo = NewPhoto {
            user_id,
            filename: &file.filename,
            file_path: file_path.to_str().unwrap(),
            thumbnail_path: thumbnail_path.as_deref(),
            file_hash: &file_hash,
            file_size: file.data.len() as i64,
            mime_type: &file.content_type,
            width: width as i32,
            height: height as i32,
        };
        
        let photo = diesel::insert_into(photos::table)
            .values(&new_photo)
            .get_result::<Photo>(&mut get_connection())
            .map_err(|e| format!("Failed to save photo metadata: {}", e))?;
        
        // 9. Queue AI processing (async)
        tokio::spawn(async move {
            if let Err(e) = process_photo_ai(&photo).await {
                eprintln!("AI processing failed for photo {}: {}", photo.id, e);
            }
        });
        
        uploaded_photos.push(photo_to_response(&photo));
    }
    
    Ok(uploaded_photos)
}
```

### Business Logic:

1. **File Validation:** Type checking, size limits
2. **Deduplication:** SHA256 hash comparison
3. **Storage Management:** Organized directory structure
4. **Thumbnail Generation:** Optimized preview images
5. **Metadata Extraction:** Image dimensions, EXIF data
6. **AI Processing Queue:** Background object/face detection
7. **Database Consistency:** Transactional operations

---

## Search Flow

### Text Search Implementation

```typescript
// Frontend: Search Interface
const handleTextSearch = async (query: string) => {
  // 1. Update search state
  setIsLoading(true);
  setTextQuery(query);
  
  try {
    // 2. Dispatch search action
    const results = await dispatch(searchPhotos({
      query,
      filters: currentFilters,
      page: 1,
      limit: 20
    })).unwrap();
    
    // 3. Update results state
    setSearchResults(results.photos);
    setTotalResults(results.total);
    
    // 4. Update URL for bookmarking
    navigate(`/search?q=${encodeURIComponent(query)}`);
  } catch (error) {
    setError(`Search failed: ${error.message}`);
  } finally {
    setIsLoading(false);
  }
};
```

```rust
// Backend: Search Handler
#[tauri::command]
pub async fn search_photos(
    request: SearchRequest,
    user_id: i32,
) -> Result<SearchResponse, String> {
    let mut query = photos::table
        .filter(photos::user_id.eq(user_id))
        .into_boxed();
    
    // 1. Apply text search filters
    if !request.query.is_empty() {
        // Search in filename and detected objects
        let search_term = format!("%{}%", request.query.to_lowercase());
        
        query = query.filter(
            photos::filename.ilike(&search_term)
                .or(
                    photos::id.eq_any(
                        objects::table
                            .filter(objects::label.ilike(&search_term))
                            .select(objects::photo_id)
                    )
                )
        );
    }
    
    // 2. Apply date range filters
    if let Some(date_from) = request.date_from {
        query = query.filter(photos::created_at.ge(date_from));
    }
    
    if let Some(date_to) = request.date_to {
        query = query.filter(photos::created_at.le(date_to));
    }
    
    // 3. Apply file type filters
    if !request.file_types.is_empty() {
        query = query.filter(photos::mime_type.eq_any(&request.file_types));
    }
    
    // 4. Apply size filters
    if let Some(min_size) = request.min_size {
        query = query.filter(photos::file_size.ge(min_size));
    }
    
    if let Some(max_size) = request.max_size {
        query = query.filter(photos::file_size.le(max_size));
    }
    
    // 5. Apply pagination
    let total = query.count().get_result::<i64>(&mut get_connection())
        .map_err(|e| format!("Failed to count results: {}", e))?;
    
    let photos = query
        .order(photos::created_at.desc())
        .limit(request.limit)
        .offset((request.page - 1) * request.limit)
        .load::<Photo>(&mut get_connection())
        .map_err(|e| format!("Failed to load photos: {}", e))?;
    
    // 6. Convert to response format
    let photo_responses: Vec<PhotoResponse> = photos
        .into_iter()
        .map(|photo| photo_to_response(&photo))
        .collect();
    
    Ok(SearchResponse {
        photos: photo_responses,
        total: total as u32,
        page: request.page,
        limit: request.limit,
        query: request.query,
    })
}
```

### CLIP-based Semantic Search (Future Implementation)

```rust
// Advanced semantic search using CLIP embeddings
pub async fn semantic_search(
    query: &str,
    user_id: i32,
    limit: i64,
) -> Result<Vec<PhotoResponse>, String> {
    // 1. Generate query embedding using CLIP
    let query_embedding = generate_text_embedding(query).await?;
    
    // 2. Find similar photo embeddings using cosine similarity
    let similar_photos = photo_embeddings::table
        .inner_join(photos::table)
        .filter(photos::user_id.eq(user_id))
        .load::<(PhotoEmbedding, Photo)>(&mut get_connection())
        .map_err(|e| format!("Failed to load embeddings: {}", e))?
        .into_iter()
        .map(|(embedding, photo)| {
            let similarity = cosine_similarity(&query_embedding, &embedding.embedding);
            (similarity, photo)
        })
        .filter(|(similarity, _)| *similarity > 0.7) // Similarity threshold
        .collect::<Vec<_>>()
        .sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap()) // Sort by similarity desc
        .take(limit as usize)
        .map(|(_, photo)| photo_to_response(&photo))
        .collect();
    
    Ok(similar_photos)
}
```

---

## AI Processing Pipeline

### Background AI Processing

```rust
// AI processing workflow for uploaded photos
pub async fn process_photo_ai(photo: &Photo) -> Result<(), String> {
    // 1. Load image for processing
    let image_data = tokio::fs::read(&photo.file_path)
        .await
        .map_err(|e| format!("Failed to read image: {}", e))?;
    
    let image = image::load_from_memory(&image_data)
        .map_err(|e| format!("Failed to decode image: {}", e))?;
    
    // 2. Object Detection with YOLOv8
    let detected_objects = detect_objects(&image).await?;
    
    // 3. Save detected objects to database
    for object in detected_objects {
        let new_object = NewObject {
            photo_id: photo.id,
            label: &object.label,
            confidence: object.confidence,
            bbox_x: object.bbox.x,
            bbox_y: object.bbox.y,
            bbox_width: object.bbox.width,
            bbox_height: object.bbox.height,
        };
        
        diesel::insert_into(objects::table)
            .values(&new_object)
            .execute(&mut get_connection())
            .map_err(|e| format!("Failed to save object: {}", e))?;
    }
    
    // 4. Face Detection with RetinaFace
    let detected_faces = detect_faces(&image).await?;
    
    // 5. Save detected faces to database
    for face in detected_faces {
        let new_face = NewFace {
            photo_id: photo.id,
            bbox_x: face.bbox.x,
            bbox_y: face.bbox.y,
            bbox_width: face.bbox.width,
            bbox_height: face.bbox.height,
            confidence: face.confidence,
            embedding: &face.embedding,
        };
        
        diesel::insert_into(faces::table)
            .values(&new_face)
            .execute(&mut get_connection())
            .map_err(|e| format!("Failed to save face: {}", e))?;
    }
    
    // 6. Generate CLIP embedding for semantic search
    let clip_embedding = generate_image_embedding(&image).await?;
    
    let new_embedding = NewPhotoEmbedding {
        photo_id: photo.id,
        embedding: &clip_embedding,
        model_version: "clip-vit-base-patch32",
    };
    
    diesel::insert_into(photo_embeddings::table)
        .values(&new_embedding)
        .execute(&mut get_connection())
        .map_err(|e| format!("Failed to save embedding: {}", e))?;
    
    Ok(())
}
```

### Business Logic:

1. **Asynchronous Processing:** Non-blocking AI operations
2. **Error Resilience:** Individual failures don't affect upload
3. **Model Management:** Version tracking for embeddings
4. **Batch Processing:** Efficient resource utilization
5. **Progress Tracking:** User feedback for long operations

---

## State Management Patterns

### Redux Store Structure

```typescript
// Central state management with Redux Toolkit
interface RootState {
  auth: AuthState;
  photos: PhotosState;
  search: SearchState;
  albums: AlbumsState;
  ui: UIState;
}

// Photos slice with async thunks
const photosSlice = createSlice({
  name: 'photos',
  initialState: {
    photos: [],
    isLoading: false,
    error: null,
    currentPage: 1,
    totalPhotos: 0,
    hasMore: true,
    selectedPhotos: [],
    uploadProgress: {},
  },
  reducers: {
    // Synchronous actions
    setSelectedPhotos: (state, action) => {
      state.selectedPhotos = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateUploadProgress: (state, action) => {
      const { fileId, progress } = action.payload;
      state.uploadProgress[fileId] = progress;
    },
  },
  extraReducers: (builder) => {
    // Async thunk handlers
    builder
      .addCase(fetchPhotos.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPhotos.fulfilled, (state, action) => {
        state.isLoading = false;
        state.photos = action.payload.photos;
        state.totalPhotos = action.payload.total;
        state.hasMore = action.payload.hasMore;
      })
      .addCase(fetchPhotos.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to fetch photos';
      });
  },
});
```

### Data Synchronization

```typescript
// Optimistic updates for better UX
const toggleFavorite = createAsyncThunk(
  'photos/toggleFavorite',
  async (photoId: string, { dispatch, getState }) => {
    // 1. Optimistic update
    dispatch(photosSlice.actions.updatePhotoOptimistic({
      id: photoId,
      changes: { is_favorite: !getCurrentPhoto(getState(), photoId).is_favorite }
    }));
    
    try {
      // 2. API call
      const result = await invoke('toggle_photo_favorite', { photoId });
      
      // 3. Confirm update
      return result;
    } catch (error) {
      // 4. Revert on failure
      dispatch(photosSlice.actions.revertOptimisticUpdate(photoId));
      throw error;
    }
  }
);
```

---

## Error Handling Strategy

### Frontend Error Boundaries

```typescript
// Global error boundary for unhandled errors
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    // Log error to monitoring service
    console.error('Error boundary caught:', error, errorInfo);
    
    // Report to error tracking
    reportError(error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Something went wrong</h2>
          <p>We're sorry, but something unexpected happened.</p>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }
    
    return this.props.children;
  }
}
```

### Backend Error Handling

```rust
// Structured error handling with user-friendly messages
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] diesel::result::Error),
    
    #[error("File system error: {0}")]
    FileSystem(#[from] std::io::Error),
    
    #[error("Authentication failed: {0}")]
    Auth(String),
    
    #[error("Validation error: {0}")]
    Validation(String),
    
    #[error("AI processing error: {0}")]
    AiProcessing(String),
}

impl From<AppError> for String {
    fn from(error: AppError) -> Self {
        match error {
            AppError::Auth(msg) => format!("Authentication failed: {}", msg),
            AppError::Validation(msg) => format!("Invalid input: {}", msg),
            AppError::Database(_) => "Database operation failed".to_string(),
            AppError::FileSystem(_) => "File operation failed".to_string(),
            AppError::AiProcessing(_) => "AI processing failed".to_string(),
        }
    }
}
```

---

## Performance Optimization Strategies

### Database Query Optimization

```rust
// Efficient pagination with cursor-based approach
pub fn get_photos_paginated(
    user_id: i32,
    cursor: Option<i32>,
    limit: i64,
) -> Result<Vec<Photo>, diesel::result::Error> {
    let mut query = photos::table
        .filter(photos::user_id.eq(user_id))
        .order(photos::created_at.desc())
        .limit(limit)
        .into_boxed();
    
    if let Some(cursor_id) = cursor {
        // Use cursor for efficient pagination
        query = query.filter(photos::id.lt(cursor_id));
    }
    
    query.load::<Photo>(&mut get_connection())
}

// Batch loading for related data
pub fn get_photos_with_objects(
    photo_ids: &[i32],
) -> Result<HashMap<i32, Vec<Object>>, diesel::result::Error> {
    let objects = objects::table
        .filter(objects::photo_id.eq_any(photo_ids))
        .load::<Object>(&mut get_connection())?;
    
    // Group objects by photo_id
    let mut grouped = HashMap::new();
    for object in objects {
        grouped.entry(object.photo_id)
            .or_insert_with(Vec::new)
            .push(object);
    }
    
    Ok(grouped)
}
```

### Frontend Performance

```typescript
// Virtual scrolling for large photo grids
const VirtualPhotoGrid = React.memo(({ photos }: { photos: Photo[] }) => {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  
  const handleScroll = useCallback(
    throttle((scrollTop: number) => {
      const itemHeight = 200;
      const containerHeight = window.innerHeight;
      
      const start = Math.floor(scrollTop / itemHeight);
      const end = Math.min(
        start + Math.ceil(containerHeight / itemHeight) + 5,
        photos.length
      );
      
      setVisibleRange({ start, end });
    }, 100),
    [photos.length]
  );
  
  const visiblePhotos = photos.slice(visibleRange.start, visibleRange.end);
  
  return (
    <div className="photo-grid-container" onScroll={handleScroll}>
      <div style={{ height: photos.length * 200 }}>
        <div style={{ transform: `translateY(${visibleRange.start * 200}px)` }}>
          {visiblePhotos.map(photo => (
            <PhotoCard key={photo.id} photo={photo} />
          ))}
        </div>
      </div>
    </div>
  );
});
```

---

## Caching Strategy

### Frontend Caching

```typescript
// RTK Query for automatic caching
const photosApi = createApi({
  reducerPath: 'photosApi',
  baseQuery: tauriQuery,
  tagTypes: ['Photo', 'Album'],
  endpoints: (builder) => ({
    getPhotos: builder.query<PhotosResponse, PhotosQuery>({
      query: (params) => ({
        command: 'get_photos',
        args: params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.photos.map(({ id }) => ({ type: 'Photo' as const, id })),
              { type: 'Photo', id: 'LIST' },
            ]
          : [{ type: 'Photo', id: 'LIST' }],
    }),
    uploadPhoto: builder.mutation<PhotoResponse, FormData>({
      query: (formData) => ({
        command: 'upload_photo',
        args: { formData },
      }),
      invalidatesTags: [{ type: 'Photo', id: 'LIST' }],
    }),
  }),
});
```

### Backend Caching

```rust
// In-memory cache for frequently accessed data
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use std::time::{Duration, Instant};

#[derive(Clone)]
struct CacheEntry<T> {
    data: T,
    expires_at: Instant,
}

pub struct MemoryCache<T> {
    cache: Arc<RwLock<HashMap<String, CacheEntry<T>>>>,
    ttl: Duration,
}

impl<T: Clone> MemoryCache<T> {
    pub fn new(ttl: Duration) -> Self {
        Self {
            cache: Arc::new(RwLock::new(HashMap::new())),
            ttl,
        }
    }
    
    pub fn get(&self, key: &str) -> Option<T> {
        let cache = self.cache.read().unwrap();
        
        if let Some(entry) = cache.get(key) {
            if entry.expires_at > Instant::now() {
                return Some(entry.data.clone());
            }
        }
        
        None
    }
    
    pub fn set(&self, key: String, value: T) {
        let mut cache = self.cache.write().unwrap();
        
        cache.insert(key, CacheEntry {
            data: value,
            expires_at: Instant::now() + self.ttl,
        });
    }
}

// Usage in photo handlers
lazy_static! {
    static ref PHOTO_CACHE: MemoryCache<Vec<PhotoResponse>> = 
        MemoryCache::new(Duration::from_secs(300)); // 5 minutes
}

pub fn get_cached_photos(user_id: i32, page: i32) -> Option<Vec<PhotoResponse>> {
    let cache_key = format!("photos_{}_{}", user_id, page);
    PHOTO_CACHE.get(&cache_key)
}
```

---

## Real-time Updates

### WebSocket Integration (Future Enhancement)

```typescript
// Real-time photo updates via WebSocket
const useRealtimePhotos = () => {
  const dispatch = useAppDispatch();
  
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080/ws');
    
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'PHOTO_UPLOADED':
          dispatch(photosSlice.actions.addPhoto(message.photo));
          break;
        case 'PHOTO_DELETED':
          dispatch(photosSlice.actions.removePhoto(message.photoId));
          break;
        case 'AI_PROCESSING_COMPLETE':
          dispatch(photosSlice.actions.updatePhoto({
            id: message.photoId,
            changes: { aiProcessingComplete: true }
          }));
          break;
      }
    };
    
    return () => ws.close();
  }, [dispatch]);
};
```

---

## Security Considerations

### Data Validation Pipeline

```rust
// Input validation with custom validators
use validator::{Validate, ValidationError};

#[derive(Debug, Validate, Deserialize)]
pub struct RegisterRequest {
    #[validate(length(min = 3, max = 50))]
    pub username: String,
    
    #[validate(email)]
    pub email: String,
    
    #[validate(custom = "validate_password")]
    pub password: String,
}

fn validate_password(password: &str) -> Result<(), ValidationError> {
    if password.len() < 8 {
        return Err(ValidationError::new("Password must be at least 8 characters"));
    }
    
    if !password.chars().any(|c| c.is_uppercase()) {
        return Err(ValidationError::new("Password must contain uppercase letter"));
    }
    
    if !password.chars().any(|c| c.is_numeric()) {
        return Err(ValidationError::new("Password must contain number"));
    }
    
    Ok(())
}

// File upload security
pub fn validate_uploaded_file(file: &UploadedFile) -> Result<(), String> {
    // Check file size (max 50MB)
    if file.data.len() > 50 * 1024 * 1024 {
        return Err("File too large (max 50MB)".to_string());
    }
    
    // Validate MIME type
    let allowed_types = [
        "image/jpeg", "image/png", "image/gif", 
        "image/webp", "image/bmp"
    ];
    
    if !allowed_types.contains(&file.content_type.as_str()) {
        return Err("Invalid file type".to_string());
    }
    
    // Validate file signature (magic bytes)
    if !is_valid_image_signature(&file.data) {
        return Err("Invalid file signature".to_string());
    }
    
    Ok(())
}
```

---

## Monitoring and Logging

### Structured Logging

```rust
// Comprehensive logging with structured data
use tracing::{info, warn, error, instrument};

#[instrument(skip(file_data))]
pub async fn process_photo_upload(
    user_id: i32,
    filename: &str,
    file_data: &[u8],
) -> Result<PhotoResponse, AppError> {
    info!(
        user_id = user_id,
        filename = filename,
        file_size = file_data.len(),
        "Starting photo upload processing"
    );
    
    let start_time = Instant::now();
    
    // Processing logic...
    
    let processing_time = start_time.elapsed();
    
    info!(
        user_id = user_id,
        filename = filename,
        processing_time_ms = processing_time.as_millis(),
        "Photo upload completed successfully"
    );
    
    Ok(photo_response)
}
```

### Performance Metrics

```typescript
// Frontend performance monitoring
const usePerformanceMonitoring = () => {
  useEffect(() => {
    // Monitor page load times
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'navigation') {
          const loadTime = entry.loadEventEnd - entry.loadEventStart;
          
          // Report to analytics
          analytics.track('page_load_time', {
            page: window.location.pathname,
            loadTime,
            timestamp: Date.now(),
          });
        }
      }
    });
    
    observer.observe({ entryTypes: ['navigation'] });
    
    return () => observer.disconnect();
  }, []);
};
```

This comprehensive data flow documentation provides a complete understanding of how data moves through the LunarVault application, from user interactions to database operations and back to the UI, including all the business logic, error handling, and performance considerations involved in each step.