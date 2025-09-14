# 🌙 LunarVault

**Self-hosted AI-powered photo management platform built with Tauri, React, and Rust**

LunarVault is a modern, privacy-focused photo management solution that combines the power of AI with the security of self-hosting. Organize, search, and discover your photos using advanced object detection and semantic search capabilities.

## ✨ Features

### 🔐 **Privacy & Security**
- **Self-hosted**: Complete control over your data
- **JWT Authentication**: Secure user management
- **Local Processing**: AI runs entirely on your hardware
- **Encrypted Storage**: Secure file handling and storage

### 🤖 **AI-Powered Intelligence**
- **Object Detection**: Automatic tagging using YOLOv8
- **Semantic Search**: Natural language photo search with CLIP
- **Smart Organization**: AI-driven photo categorization
- **Duplicate Detection**: Automatic duplicate photo identification

### 🎨 **Modern Interface**
- **Responsive Design**: Beautiful UI that works on all devices
- **Infinite Scrolling**: Smooth photo browsing experience
- **Drag & Drop Upload**: Intuitive photo management
- **Real-time Search**: Instant search results as you type

### ⚡ **Performance**
- **Virtual Scrolling**: Handle thousands of photos smoothly
- **Thumbnail Generation**: Fast preview loading
- **Background Processing**: Non-blocking AI analysis
- **Optimized Storage**: Efficient file organization

## 🏗️ Architecture

### Frontend (React + TypeScript)
- **React 18** with hooks and modern patterns
- **Material-UI (MUI)** for consistent design
- **Redux Toolkit** for state management
- **React Router** for navigation
- **React Window** for virtualized scrolling

### Backend (Rust + Tauri)
- **Tauri** for desktop application framework
- **Axum** for high-performance web server
- **Diesel** for type-safe database operations
- **SQLite** for local data storage
- **ONNX Runtime** for AI model inference

### AI Models
- **YOLOv8** for object detection
- **CLIP** for semantic embeddings
- **Custom processing pipeline** for optimal performance

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Rust** 1.70+ with Cargo
- **Git** for version control

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/lunarvault.git
   cd lunarvault
   ```

2. **Install frontend dependencies**
   ```bash
   npm install
   ```

3. **Install Rust dependencies**
   ```bash
   cd src-tauri
   cargo build
   ```

4. **Set up AI models** (see [models/README.md](models/README.md))
   ```bash
   # Download YOLOv8 model
   mkdir -p models
   cd models
   wget https://github.com/ultralytics/assets/releases/download/v8.2.0/yolov8n.onnx
   ```

5. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

6. **Initialize database**
   ```bash
   cd src-tauri
   diesel migration run
   ```

### Development

1. **Start the frontend development server**
   ```bash
   npm run dev
   ```

2. **Start the Tauri development app**
   ```bash
   npm run tauri dev
   ```

### Production Build

```bash
# Build the complete application
npm run tauri build
```

## 📁 Project Structure

```
lunarvault/
├── src/                          # React frontend
│   ├── components/
│   │   ├── auth/                 # Authentication components
│   │   ├── layout/               # Layout components
│   │   ├── pages/                # Page components
│   │   └── photos/               # Photo-related components
│   ├── store/                    # Redux store and slices
│   └── types/                    # TypeScript type definitions
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── api/                  # REST API endpoints
│   │   ├── ai/                   # AI processing modules
│   │   ├── database/             # Database models and schema
│   │   └── lib.rs                # Main application entry
│   ├── migrations/               # Database migrations
│   └── Cargo.toml                # Rust dependencies
├── models/                       # AI model files
│   ├── yolov8n.onnx             # Object detection model
│   └── clip-vit-base-patch32/    # CLIP model files
└── uploads/                      # User uploaded photos
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL=sqlite:./lunarvault.db

# File Storage
UPLOAD_DIR=uploads
THUMBNAIL_DIR=thumbnails

# AI Models
YOLO_MODEL_PATH=models/yolov8n.onnx
CLIP_MODEL_DIR=models/clip-vit-base-patch32

# Security
JWT_SECRET=your-super-secret-jwt-key-here

# Server
SERVER_PORT=3000
SERVER_HOST=127.0.0.1
```

## 🔍 API Documentation

Once running, visit `http://localhost:3000/swagger-ui` for interactive API documentation.

### Key Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User authentication
- `POST /api/photos/upload` - Photo upload
- `GET /api/photos` - List photos with pagination
- `GET /api/search` - Search photos by filename
- `GET /api/search/objects` - Search photos by detected objects

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
