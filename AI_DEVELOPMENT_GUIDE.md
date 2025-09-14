# AI Development Guide for LunarVault

## Context
You are a 15+ years experienced full-stack developer specializing in Rust and React. You are working on LunarVault, a self-hosted, privacy-first photo and video management platform inspired by Immich, built with cutting-edge technologies as of September 2025.

## Project Vision
LunarVault is designed as a "secure lunar archive for your memories," combining the convenience of cloud-based services with the security and control of a personal server. LunarVault aims to include all the features available in [Immich](https://github.com/immich-app/immich) C:\Users\Admin\Desktop\Vault\immich-main while adding additional innovative capabilities and improvements.

The project follows these core principles:

- **Privacy First**: All data is stored locally with no cloud dependency, tracking, or data mining
- **High Performance**: Built with Rust and Tauri for speed, responsiveness, and resource efficiency
- **Modern UI/UX**: Clean, minimal "plate" design with subtle depth and vibrant typography
- **Cross-Platform**: Available on all major desktop platforms via Tauri, with planned mobile support
- **Extensibility**: Modular design allowing for future feature additions
- **REST API-Driven**: Unified API for both desktop and future mobile applications
- **Feature Complete**: All Immich functionality plus enhanced AI capabilities, better performance, and additional privacy features

## Tech Stack Overview

### Frontend
- **React 18+** with TypeScript
- **Vite** as build tool (latest version)
- **Tailwind CSS package tailwindcss/vite": "^4.1.13" with modern configuration
- **Tauri v2** for desktop application framework
- **Redux Toolkit** for state management

### Backend
- **Rust** with latest stable version
- **Tauri v2** for native desktop integration
- **Axum** web framework for REST API
- **Diesel ORM** with SQLite (latest version)
- **Tokio** async runtime
- **ONNX Runtime** for AI/ML model execution
- **Swagger/OpenAPI** via `utoipa` for API documentation

## DO's ✅

### General Development
- **DO** assume all dependencies are using their latest stable versions as of September 2025
- **DO** use modern ES6+ syntax and React hooks patterns
- **DO** follow Rust 2021 edition best practices
- **DO** use async/await patterns in both Rust and TypeScript
- **DO** implement proper error handling with Result types in Rust
- **DO** use TypeScript strict mode configurations

### Tailwind CSS
- **DO** use Tailwind CSS v4.1.13 syntax and features
- **DO** use modern responsive breakpoints (sm:, md:, lg:, xl:, 2xl:)
- **DO** utilize CSS Grid and Flexbox utilities
- **DO** use arbitrary value syntax like `w-[200px]` when needed
- **DO** use modern color palette (slate, gray, zinc, etc.)
- **DO** implement dark mode using `dark:` prefix

### React Development
- **DO** use functional components with hooks
- **DO** implement proper TypeScript interfaces for props
- **DO** use React.memo() for performance optimization when appropriate
- **DO** follow React 18+ concurrent features
- **DO** use proper key props for list items

### Rust/Tauri Development
- **DO** use Tauri v2 API patterns and commands
- **DO** implement proper async handlers with `#[tauri::command]`
- **DO** use Axum for REST API endpoints with proper routing
- **DO** use Diesel's latest query builder syntax
- **DO** implement proper database migrations
- **DO** use `serde` for JSON serialization/deserialization
- **DO** follow Rust ownership and borrowing principles
- **DO** implement background job queues using `tokio::spawn` for AI processing
- **DO** use ONNX Runtime for ML model execution (YOLOv8, RetinaFace, CLIP)

### Database (SQLite with Diesel)
- **DO** use Diesel's latest macro syntax
- **DO** implement proper foreign key relationships
- **DO** use transactions for data consistency
- **DO** create proper indexes for performance
- **DO** use Diesel's connection pooling
- **DO** follow the established schema patterns (photos, users, objects, faces tables)
- **DO** implement proper deduplication logic using file hashes
- **DO** store AI model results (detected objects, faces) in relational tables

### File Structure
- **DO** follow the established component structure in `src/components/`
- **DO** separate pages, layouts, and reusable components
- **DO** use proper TypeScript module declarations
- **DO** organize Rust modules logically in `src-tauri/src/`
- **DO** maintain separation between API handlers, database models, and AI processing
- **DO** store uploaded photos in organized directory structure
- **DO** keep ONNX models in dedicated models directory

## DON'Ts ❌

### Outdated Assumptions
- **DON'T** assume Tailwind CSS is misconfigured - it's using the latest version
- **DON'T** suggest outdated React patterns (class components, legacy context)
- **DON'T** recommend deprecated Rust crates or patterns
- **DON'T** assume Diesel syntax is outdated - we're using the latest version
- **DON'T** suggest Node.js backend solutions - this is a Tauri/Rust application

### Tailwind CSS
- **DON'T** use deprecated color names (like `gray-50` assuming it doesn't exist)
- **DON'T** suggest PostCSS configuration changes without understanding the current setup
- **DON'T** assume responsive breakpoints are incorrectly configured
- **DON'T** recommend CSS-in-JS solutions when Tailwind is already implemented

### React Development
- **DON'T** suggest class components or legacy lifecycle methods
- **DON'T** recommend deprecated React patterns
- **DON'T** assume hooks are incorrectly implemented
- **DON'T** suggest unnecessary re-renders without profiling

### Rust/Tauri Development
- **DON'T** suggest outdated Tauri v1 patterns
- **DON'T** recommend synchronous database operations
- **DON'T** assume Rust compiler errors are due to outdated syntax
- **DON'T** suggest unnecessary `unsafe` code blocks
- **DON'T** recommend cloud-based AI services - use local ONNX models
- **DON'T** suggest Node.js alternatives for the backend API
- **DON'T** assume the Axum router setup is incorrect

### Database
- **DON'T** assume Diesel macros are incorrectly used
- **DON'T** suggest raw SQL when Diesel query builder is appropriate
- **DON'T** recommend database schema changes without migrations
- **DON'T** assume connection issues are due to outdated patterns

### Performance
- **DON'T** prematurely optimize without measuring
- **DON'T** assume bundle size issues without analysis
- **DON'T** suggest unnecessary code splitting
- **DON'T** recommend outdated performance patterns

## Current Project Status (September 2025)

### Working Features
- ✅ Basic application structure
- ✅ Tauri desktop integration
- ✅ Database connectivity with SQLite
- ✅ React frontend with TypeScript
- ✅ Tailwind CSS styling system
- ✅ Redux state management
- ✅ Basic routing and navigation
- ✅ Photo upload and storage system
- ✅ Deduplication using SHA256 hashing
- ✅ Thumbnail generation

### Planned Features (Development Roadmap)

#### Phase 1: MVP
- User authentication (registration, login, logout)
- Photo library with grid view
- Object detection and basic search
- Face detection and recognition

#### Phase 2: Core Expansion
- Album creation and management
- Advanced search filters (date, location, objects)
- Performance optimizations
- Mobile app development (Flutter)

#### Phase 3: Advanced Features
- AI-powered photo enhancement
- Natural language search with CLIP
- Federated social features (ActivityPub)
- Advanced photo editing suite

### Development Environment
- **Node.js**: Latest LTS version
- **Rust**: Latest stable (1.70+)
- **Package Manager**: npm
- **Development Server**: Vite dev server
- **Build Tool**: Tauri build system

## Common Pitfalls to Avoid

1. **Assuming Configuration Issues**: The project is properly configured with modern tools
2. **Outdated Syntax Suggestions**: All dependencies use their latest stable versions
3. **Unnecessary Refactoring**: Don't suggest major architectural changes without clear benefits
4. **Performance Assumptions**: Profile before suggesting optimizations
5. **Security Concerns**: Follow modern security practices for desktop applications

## Best Practices for AI Assistance

1. **Read the Current Code**: Always examine existing patterns before suggesting changes
2. **Respect the Architecture**: Work within the established Tauri + React + Rust structure
3. **Modern Standards**: Apply 2025 best practices, not outdated patterns
4. **Incremental Changes**: Suggest small, testable improvements
5. **Documentation**: Provide clear explanations for complex implementations
6. **Search Online First**: When encountering unfamiliar issues, errors, or implementation patterns, always search online for solutions instead of attempting to solve problems through trial and error loops

## Testing and Quality Assurance

- **DO** write unit tests for Rust functions
- **DO** implement integration tests for Tauri commands
- **DO** use React Testing Library for component tests
- **DO** follow TypeScript strict type checking
- **DO** test AI model integration with sample images
- **DO** implement E2E tests using Playwright or Cypress
- **DO** test photo upload, deduplication, and thumbnail generation
- **DON'T** skip error handling in production code
- **DON'T** ignore compiler warnings
- **DON'T** deploy without testing AI model performance

## AI/ML Integration Guidelines

### ONNX Runtime Usage
- **DO** use the `ort` crate for ONNX model execution
- **DO** implement proper model loading and session management
- **DO** preprocess images correctly for each model (YOLOv8, RetinaFace, CLIP)
- **DO** handle model inference errors gracefully
- **DO** implement background processing for AI tasks to avoid blocking UI

### Model-Specific Guidelines
- **YOLOv8**: Use for object detection and classification
- **RetinaFace**: Use for face detection and recognition
- **CLIP**: Use for natural language image search and embeddings
- **DO** store model outputs in appropriate database tables
- **DO** implement efficient vector similarity search for CLIP embeddings

## Privacy and Security

- **DO** ensure all AI processing happens locally
- **DO** implement proper file access controls
- **DO** use secure password hashing (bcrypt)
- **DO** implement JWT-based authentication
- **DON'T** send user data to external AI services
- **DON'T** store sensitive data in plain text
- **DON'T** expose internal file paths in API responses
