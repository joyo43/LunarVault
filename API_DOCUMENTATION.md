# LunarVault API Documentation

## Overview

LunarVault provides a RESTful API built with Rust/Axum for managing photos, users, and AI-powered features. The API follows OpenAPI 3.0 specifications and includes comprehensive authentication, photo management, search capabilities, and AI-powered object/face detection.

**Base URL:** `http://localhost:3000/api`

**API Version:** v1

**Documentation:** Available at `http://localhost:3000/swagger-ui/` (Swagger UI)

---

## Authentication

### Overview
LunarVault uses JWT (JSON Web Token) based authentication. All protected endpoints require a valid JWT token in the Authorization header.

**Header Format:**
```
Authorization: Bearer <jwt_token>
```

### Authentication Endpoints

#### POST /api/auth/register
**Purpose:** Register a new user account

**Request Body:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

**Response (201 Created):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "role": "user",
    "created_at": "2025-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid input data
- `409 Conflict`: User already exists
- `500 Internal Server Error`: Server error

**Validation Rules:**
- Username: 3-50 characters, alphanumeric and underscores only
- Email: Valid email format
- Password: Minimum 8 characters

---

#### POST /api/auth/login
**Purpose:** Authenticate user and receive JWT token

**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "role": "user",
    "created_at": "2025-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Missing email or password
- `401 Unauthorized`: Invalid credentials
- `500 Internal Server Error`: Server error

---

## Photos API

### Overview
Manage photo uploads, retrieval, and metadata. All photo endpoints require authentication.

### Photo Data Model
```json
{
  "id": 1,
  "filename": "IMG_001.jpg",
  "file_path": "/uploads/user_1/2025/01/uuid.jpg",
  "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
  "file_hash": "sha256_hash_string",
  "file_size": 2048576,
  "mime_type": "image/jpeg",
  "width": 1920,
  "height": 1080,
  "created_at": "2025-01-15T10:30:00Z"
}
```

### Photo Endpoints

#### POST /api/photos/upload
**Purpose:** Upload one or more photos with automatic deduplication and thumbnail generation

**Authentication:** Required

**Request:** Multipart form data
```
Content-Type: multipart/form-data

file: <binary_image_data>
```

**Supported Formats:**
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)
- BMP (.bmp)
- WebP (.webp)

**Response (201 Created):**
```json
{
  "id": 1,
  "filename": "IMG_001.jpg",
  "file_path": "/uploads/user_1/2025/01/uuid.jpg",
  "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
  "file_hash": "a1b2c3d4e5f6...",
  "file_size": 2048576,
  "mime_type": "image/jpeg",
  "width": 1920,
  "height": 1080,
  "created_at": "2025-01-15T10:30:00Z"
}
```

**Error Responses:**
- `400 Bad Request`: Unsupported file type or invalid file
- `401 Unauthorized`: Missing or invalid JWT token
- `409 Conflict`: Photo already exists (duplicate hash)
- `413 Payload Too Large`: File size exceeds limit
- `500 Internal Server Error`: Upload or processing error

**Business Logic:**
- Automatic SHA256 hash calculation for deduplication
- Thumbnail generation (300x300px, maintaining aspect ratio)
- EXIF data extraction for metadata
- File organization by user and date
- Background AI processing for object/face detection

---

#### GET /api/photos
**Purpose:** Retrieve paginated list of user's photos

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)

**Example Request:**
```
GET /api/photos?page=1&limit=50
Authorization: Bearer <jwt_token>
```

**Response (200 OK):**
```json
{
  "photos": [
    {
      "id": 1,
      "filename": "IMG_001.jpg",
      "file_path": "/uploads/user_1/2025/01/uuid.jpg",
      "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
      "file_hash": "a1b2c3d4e5f6...",
      "file_size": 2048576,
      "mime_type": "image/jpeg",
      "width": 1920,
      "height": 1080,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 50
}
```

**Error Responses:**
- `401 Unauthorized`: Missing or invalid JWT token
- `500 Internal Server Error`: Database error

---

#### GET /api/photos/{id}
**Purpose:** Retrieve specific photo by ID

**Authentication:** Required

**Path Parameters:**
- `id`: Photo ID (integer)

**Response (200 OK):**
```json
{
  "id": 1,
  "filename": "IMG_001.jpg",
  "file_path": "/uploads/user_1/2025/01/uuid.jpg",
  "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
  "file_hash": "a1b2c3d4e5f6...",
  "file_size": 2048576,
  "mime_type": "image/jpeg",
  "width": 1920,
  "height": 1080,
  "created_at": "2025-01-15T10:30:00Z"
}
```

**Error Responses:**
- `401 Unauthorized`: Missing or invalid JWT token
- `404 Not Found`: Photo not found or not owned by user
- `500 Internal Server Error`: Database error

---

## Search API

### Overview
Provides text-based and object-based search capabilities. Currently supports filename search with planned CLIP-based semantic search.

### Search Endpoints

#### GET /api/search
**Purpose:** Search photos by text query (filename-based, with future semantic search)

**Authentication:** Required

**Query Parameters:**
- `query` (required): Search term
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)

**Example Request:**
```
GET /api/search?query=vacation&page=1&limit=20
Authorization: Bearer <jwt_token>
```

**Response (200 OK):**
```json
{
  "photos": [
    {
      "id": 1,
      "filename": "vacation_beach.jpg",
      "file_path": "/uploads/user_1/2025/01/uuid.jpg",
      "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
      "file_hash": "a1b2c3d4e5f6...",
      "file_size": 2048576,
      "mime_type": "image/jpeg",
      "width": 1920,
      "height": 1080,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 20,
  "query": "vacation"
}
```

**Error Responses:**
- `400 Bad Request`: Missing query parameter
- `401 Unauthorized`: Missing or invalid JWT token
- `500 Internal Server Error`: Search error

---

#### GET /api/search/objects
**Purpose:** Search photos by detected objects

**Authentication:** Required

**Query Parameters:**
- `query` (required): Object label to search for
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20, max: 100)

**Example Request:**
```
GET /api/search/objects?query=dog&page=1&limit=20
Authorization: Bearer <jwt_token>
```

**Response (200 OK):**
```json
{
  "photos": [
    {
      "id": 1,
      "filename": "my_dog.jpg",
      "file_path": "/uploads/user_1/2025/01/uuid.jpg",
      "thumbnail_path": "/thumbnails/user_1/2025/01/uuid_thumb.jpg",
      "file_hash": "a1b2c3d4e5f6...",
      "file_size": 2048576,
      "mime_type": "image/jpeg",
      "width": 1920,
      "height": 1080,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ],
  "total": 15,
  "page": 1,
  "limit": 20,
  "query": "dog"
}
```

**Error Responses:**
- `400 Bad Request`: Missing query parameter
- `401 Unauthorized`: Missing or invalid JWT token
- `500 Internal Server Error`: Search error

---

## Database Schema

### Tables Overview

#### users
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    role TEXT DEFAULT 'user'
);
```

#### photos
```sql
CREATE TABLE photos (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    thumbnail_path TEXT,
    file_hash TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type TEXT NOT NULL,
    width INTEGER,
    height INTEGER,
    taken_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

#### objects
```sql
CREATE TABLE objects (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    confidence REAL NOT NULL,
    bbox_x REAL NOT NULL,
    bbox_y REAL NOT NULL,
    bbox_width REAL NOT NULL,
    bbox_height REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos(id)
);
```

#### faces
```sql
CREATE TABLE faces (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    bbox_x REAL NOT NULL,
    bbox_y REAL NOT NULL,
    bbox_width REAL NOT NULL,
    bbox_height REAL NOT NULL,
    embedding TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos(id)
);
```

#### photo_embeddings
```sql
CREATE TABLE photo_embeddings (
    id INTEGER PRIMARY KEY,
    photo_id INTEGER NOT NULL,
    embedding TEXT NOT NULL,
    model_name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (photo_id) REFERENCES photos(id)
);
```

---

## Error Handling

### Standard Error Response Format
```json
{
  "error": "Error message description",
  "code": "ERROR_CODE",
  "details": {
    "field": "Additional error details"
  }
}
```

### HTTP Status Codes
- `200 OK`: Successful request
- `201 Created`: Resource created successfully
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Authentication required or invalid
- `403 Forbidden`: Access denied
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists
- `413 Payload Too Large`: File size exceeds limit
- `422 Unprocessable Entity`: Validation errors
- `500 Internal Server Error`: Server error

### Common Error Scenarios

1. **Authentication Errors:**
   - Missing Authorization header
   - Invalid JWT token
   - Expired JWT token

2. **Validation Errors:**
   - Invalid email format
   - Password too short
   - Unsupported file type

3. **Business Logic Errors:**
   - Duplicate photo upload
   - User already exists
   - Photo not found

---

## Rate Limiting

**Current Status:** Not implemented

**Planned Implementation:**
- 100 requests per minute per user for general endpoints
- 10 uploads per minute for photo upload endpoint
- 50 search requests per minute for search endpoints

---

## Performance Considerations

### Photo Upload
- Maximum file size: 50MB per photo
- Supported concurrent uploads: 5 per user
- Thumbnail generation: Asynchronous background processing
- AI processing: Queued background jobs

### Search Performance
- Database indexes on frequently queried fields
- Pagination required for large result sets
- CLIP embeddings stored for semantic search (planned)

### Caching Strategy
- Photo metadata cached in memory
- Thumbnail serving with HTTP caching headers
- Search results cached for common queries

---

## Security Features

### Authentication Security
- JWT tokens with configurable expiration
- Password hashing using bcrypt
- Secure password requirements

### File Security
- File type validation
- Virus scanning (planned)
- User-isolated file storage
- Secure file serving with access control

### API Security
- CORS configuration
- Request size limits
- SQL injection prevention via Diesel ORM
- XSS protection in responses

---

## Future API Enhancements

### Planned Features
1. **Albums API**: Create and manage photo albums
2. **Sharing API**: Share photos and albums with other users
3. **Favorites API**: Mark and manage favorite photos
4. **Tags API**: Custom tagging system
5. **CLIP Search**: Semantic search using natural language
6. **Face Recognition**: Group photos by detected faces
7. **Bulk Operations**: Batch photo operations
8. **Export API**: Export photos and metadata

### API Versioning
- Current version: v1
- Backward compatibility maintained
- Deprecation notices for breaking changes
- Version specified in URL path: `/api/v1/`