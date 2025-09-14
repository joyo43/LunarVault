# LunarVault UI Documentation

## Overview

LunarVault features a modern, responsive React-based user interface built with TypeScript, Tailwind CSS, and Redux Toolkit. The UI follows a "plate" design philosophy with subtle depth, vibrant typography, and smooth animations.

**Design System:**
- **Framework:** React 18+ with TypeScript
- **Styling:** Tailwind CSS v4.1.13
- **State Management:** Redux Toolkit
- **Theme:** Gradient-based with amber/orange accents
- **Responsive:** Mobile-first design with breakpoints

---

## Page Components

### 1. PhotosPage Component

**Location:** `src/components/pages/PhotosPage.tsx`

**Purpose:** Main photo management interface for viewing, uploading, and organizing photos

#### UI Elements:

##### Header Section
```tsx
// Expected data format: None (static content)
<div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
  <h1>Photos</h1>
  <p>Your personal photo vault</p>
  <button>Upload Photos</button>
</div>
```

**Data Requirements:**
- No external data needed
- Static text content
- Upload button triggers file dialog

##### Upload Button
```tsx
// Expected interaction: onClick -> setUploadDialogOpen(true)
<button className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl">
  <CloudArrowUpIcon />
  Upload Photos
</button>
```

**Behavior:**
- Opens upload dialog on click
- Gradient hover effects
- Icon animation on hover

##### Photo Grid Container
```tsx
// Expected data format: Photo[]
interface Photo {
  id: number;
  filename: string;
  file_path: string;
  thumbnail_path: string | null;
  file_hash: string;
  file_size: number;
  mime_type: string;
  created_at: string;
  is_favorite?: boolean;
}
```

**Data Requirements:**
- Array of Photo objects from Redux store
- Thumbnail URLs for display
- Loading state boolean
- Error state string

##### Empty State
```tsx
// Displayed when: photos.length === 0 && !isLoading
<div className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-16 text-center">
  <CloudArrowUpIcon className="w-12 h-12 text-blue-600" />
  <h3>No photos yet</h3>
  <p>Start building your photo vault by uploading some images</p>
  <button>Upload Your First Photos</button>
</div>
```

**Validation Rules:**
- Shows only when photo array is empty
- Hides during loading states
- Button triggers same upload flow

##### Upload Dialog
```tsx
// Expected data format: File[]
// Triggered by: uploadDialogOpen === true
<div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
  <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl p-8">
    <h2>Upload Photos</h2>
    <div {...getRootProps()} className="border-2 border-dashed border-blue-300">
      <input {...getInputProps()} />
      <CloudArrowUpIcon />
      <p>Drag & drop photos here, or click to select</p>
    </div>
  </div>
</div>
```

**Data Requirements:**
- File objects from drag-and-drop or file picker
- Upload progress state
- Error messages for invalid files

**Validation Rules:**
- Accepts: .jpeg, .jpg, .png, .gif, .bmp, .webp
- Multiple file selection allowed
- File size limits enforced

---

### 2. SearchPage Component

**Location:** `src/components/pages/SearchPage.tsx`

**Purpose:** Advanced search interface with text and object-based search capabilities

#### UI Elements:

##### Search Header
```tsx
// Expected data format: None (static)
<div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-3xl p-8">
  <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 bg-clip-text text-transparent">
    Search Photos
  </h1>
  <p>Find your memories with AI-powered search</p>
</div>
```

##### Search Tabs
```tsx
// Expected data format: tabValue: number (0 or 1)
<div className="flex space-x-1 bg-slate-100/50 dark:bg-slate-800/50 rounded-2xl p-1">
  <button className={tabValue === 0 ? 'bg-white shadow-lg' : 'hover:bg-white/50'}>
    Text Search
  </button>
  <button className={tabValue === 1 ? 'bg-white shadow-lg' : 'hover:bg-white/50'}>
    Object Search
  </button>
</div>
```

**Behavior:**
- Tab switching updates tabValue state
- Active tab has different styling
- Smooth transition animations

##### Text Search Input
```tsx
// Expected data format: textQuery: string
<div className="relative">
  <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-amber-500" />
  <input
    type="text"
    value={textQuery}
    onChange={(e) => setTextQuery(e.target.value)}
    onKeyPress={handleKeyPress}
    placeholder="Search by description, location, or content..."
    className="w-full pl-12 pr-4 py-4 bg-white/80 backdrop-blur-xl rounded-2xl"
  />
</div>
```

**Data Requirements:**
- textQuery string from state
- Search results array
- Loading state boolean

**Validation Rules:**
- Minimum 1 character to search
- Enter key triggers search
- Real-time validation feedback

##### Object Search Interface
```tsx
// Expected data format: selectedObjects: string[], commonObjects: string[]
<div className="space-y-4">
  <div className="flex flex-wrap gap-2">
    {commonObjects.map(object => (
      <button
        key={object}
        onClick={() => toggleObjectSelection(object)}
        className={selectedObjects.includes(object) 
          ? 'bg-amber-500 text-white' 
          : 'bg-white/80 text-slate-700 hover:bg-amber-100'
        }
      >
        {object}
      </button>
    ))}
  </div>
</div>
```

**Data Requirements:**
- Array of common object labels
- Selected objects array
- Object detection results

**Behavior:**
- Toggle selection on click
- Visual feedback for selected items
- Multiple selection allowed

##### Advanced Filters
```tsx
// Expected data format: SearchFilters interface
interface SearchFilters {
  dateFrom: string;
  dateTo: string;
  location: string;
  fileType: string;
  minSize: number;
  maxSize: number;
  hasLocation: boolean;
  hasFaces: boolean;
}
```

**Filter Components:**

1. **Date Range Picker:**
```tsx
<div className="grid grid-cols-2 gap-4">
  <input
    type="date"
    value={filters.dateFrom}
    onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
    className="bg-white/80 backdrop-blur-xl rounded-xl p-3"
  />
  <input
    type="date"
    value={filters.dateTo}
    onChange={(e) => handleFilterChange('dateTo', e.target.value)}
    className="bg-white/80 backdrop-blur-xl rounded-xl p-3"
  />
</div>
```

2. **File Type Selector:**
```tsx
<select
  value={filters.fileType}
  onChange={(e) => handleFilterChange('fileType', e.target.value)}
  className="bg-white/80 backdrop-blur-xl rounded-xl p-3"
>
  <option value="all">All Types</option>
  <option value="image/jpeg">JPEG</option>
  <option value="image/png">PNG</option>
  <option value="image/gif">GIF</option>
</select>
```

3. **Size Range Slider:**
```tsx
<input
  type="range"
  min="0"
  max="100"
  value={filters.maxSize}
  onChange={(e) => handleFilterChange('maxSize', parseInt(e.target.value))}
  className="w-full h-2 bg-amber-200 rounded-lg appearance-none cursor-pointer"
/>
```

##### Search Results Grid
```tsx
// Expected data format: SearchResponse
interface SearchResponse {
  photos: Photo[];
  total: number;
  page: number;
  limit: number;
  query: string;
}
```

**Display Logic:**
- Grid layout with responsive columns
- Pagination controls
- Loading states with skeletons
- Empty results messaging

---

### 3. PeoplePage Component

**Location:** `src/components/pages/PeoplePage.tsx`

**Purpose:** Face detection and people management interface

#### UI Elements:

##### People Stats Cards
```tsx
// Expected data format: People statistics
interface PeopleStats {
  totalPeople: number;
  favoritePeople: number;
  hiddenPeople: number;
  totalPhotos: number;
}

<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
  <div className="bg-gradient-to-br from-amber-50 to-orange-100 backdrop-blur-xl rounded-3xl p-6">
    <div className="flex items-center justify-between">
      <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center">
        <UsersIcon className="w-7 h-7 text-white" />
      </div>
      <div className="text-right">
        <p className="text-3xl font-semibold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
          {totalPeople}
        </p>
        <p className="text-slate-600 font-medium">Total People</p>
      </div>
    </div>
  </div>
</div>
```

**Data Requirements:**
- People count statistics
- Photo count per person
- Favorite/hidden status counts

##### Person Cards
```tsx
// Expected data format: Person interface
interface Person {
  id: string;
  name: string;
  photoCount: number;
  thumbnailUrl: string;
  isFavorite: boolean;
  isHidden: boolean;
  lastSeen: string;
}

<div className="bg-gradient-to-br from-amber-50/80 to-orange-100/80 backdrop-blur-xl rounded-3xl p-6 border border-amber-200/50">
  <div className="relative mb-4">
    <img
      src={person.thumbnailUrl || '/placeholder-avatar.svg'}
      alt={person.name}
      className="w-full h-48 object-cover rounded-2xl"
    />
    <button
      onClick={() => toggleFavorite(person.id)}
      className="absolute top-3 right-3 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full"
    >
      <HeartIcon className={person.isFavorite ? 'text-red-500 fill-current' : 'text-slate-400'} />
    </button>
  </div>
  <div className="space-y-2">
    <h3 className="font-semibold text-lg text-slate-800">{person.name}</h3>
    <p className="text-amber-600 font-medium">{person.photoCount} photos</p>
    <span className="inline-block px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-sm">
      {person.isHidden ? 'Hidden' : 'Visible'}
    </span>
  </div>
</div>
```

**Interaction Flows:**
1. **Favorite Toggle:** Click heart icon → API call → Update UI state
2. **Hide/Show Toggle:** Click visibility button → Update person status
3. **View Photos:** Click person card → Navigate to person's photos
4. **Edit Name:** Double-click name → Inline editing mode

---

### 4. AlbumsPage Component

**Location:** `src/components/pages/AlbumsPage.tsx`

**Purpose:** Album creation and management interface

#### UI Elements:

##### Album Grid
```tsx
// Expected data format: Album[]
interface Album {
  id: string;
  name: string;
  description?: string;
  photoCount: number;
  coverPhotoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
  {albums.map(album => (
    <div key={album.id} className="bg-gradient-to-br from-amber-50/80 to-orange-100/80 backdrop-blur-xl rounded-3xl p-6">
      <div className="relative mb-4">
        <img
          src={album.coverPhotoUrl || '/placeholder-album.svg'}
          alt={album.name}
          className="w-full h-48 object-cover rounded-2xl"
        />
        <div className="absolute bottom-3 right-3 bg-black/70 text-white px-3 py-1 rounded-full text-sm">
          {album.photoCount} photos
        </div>
      </div>
      <h3 className="font-semibold text-lg text-slate-800 mb-2">{album.name}</h3>
      {album.description && (
        <p className="text-slate-600 text-sm mb-3">{album.description}</p>
      )}
      <p className="text-amber-600 text-sm">Updated {formatDate(album.updatedAt)}</p>
    </div>
  ))}
</div>
```

**Data Requirements:**
- Album metadata array
- Cover photo URLs
- Photo count per album
- Creation/update timestamps

##### Create Album Dialog
```tsx
// Expected data format: NewAlbum form data
interface NewAlbum {
  name: string;
  description: string;
  selectedPhotos: string[];
}

<div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
  <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl p-8 w-full max-w-2xl">
    <h2 className="text-2xl font-bold mb-6">Create New Album</h2>
    <form onSubmit={handleCreateAlbum}>
      <input
        type="text"
        placeholder="Album name"
        value={newAlbum.name}
        onChange={(e) => setNewAlbum({...newAlbum, name: e.target.value})}
        className="w-full p-4 bg-white/80 backdrop-blur-xl rounded-2xl mb-4"
        required
      />
      <textarea
        placeholder="Description (optional)"
        value={newAlbum.description}
        onChange={(e) => setNewAlbum({...newAlbum, description: e.target.value})}
        className="w-full p-4 bg-white/80 backdrop-blur-xl rounded-2xl mb-6 h-24"
      />
      <div className="flex justify-end space-x-4">
        <button type="button" onClick={() => setCreateDialogOpen(false)}>
          Cancel
        </button>
        <button type="submit" className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-3 rounded-2xl">
          Create Album
        </button>
      </div>
    </form>
  </div>
</div>
```

**Validation Rules:**
- Album name: Required, 1-100 characters
- Description: Optional, max 500 characters
- Photo selection: Optional during creation

---

## Shared UI Components

### 1. PhotoGrid Component

**Location:** `src/components/photos/PhotoGrid.tsx`

**Purpose:** Reusable photo grid with masonry layout

```tsx
// Expected data format: Photo[] from Redux store
interface PhotoGridProps {
  onPhotoClick?: (photo: Photo) => void;
  selectable?: boolean;
  selectedPhotos?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
}

<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
  {photos.map(photo => (
    <div
      key={photo.id}
      className="relative group cursor-pointer overflow-hidden rounded-2xl bg-white/80 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all duration-300"
      onClick={() => onPhotoClick?.(photo)}
    >
      <img
        src={photo.thumbnail_path || photo.file_path}
        alt={photo.filename}
        className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
      {selectable && (
        <div className="absolute top-3 left-3">
          <input
            type="checkbox"
            checked={selectedPhotos?.includes(photo.id.toString()) || false}
            onChange={(e) => handleSelectionChange(photo.id.toString(), e.target.checked)}
            className="w-5 h-5 rounded border-2 border-white bg-white/80 backdrop-blur-sm"
          />
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
        <p className="text-white text-sm font-medium truncate">{photo.filename}</p>
        <p className="text-white/80 text-xs">{formatFileSize(photo.file_size)}</p>
      </div>
    </div>
  ))}
</div>
```

**Features:**
- Responsive grid layout
- Lazy loading for performance
- Hover effects and animations
- Optional selection mode
- Thumbnail fallback handling

### 2. LoadingSpinner Component

```tsx
// Used throughout the app for loading states
<div className="flex items-center justify-center p-8">
  <div className="relative">
    <div className="w-12 h-12 border-4 border-blue-200 rounded-full animate-spin">
      <div className="absolute top-0 left-0 w-12 h-12 border-4 border-transparent border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  </div>
</div>
```

### 3. ErrorMessage Component

```tsx
// Expected data format: error: string | null
interface ErrorMessageProps {
  error: string;
  onDismiss?: () => void;
}

{error && (
  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl mb-6 flex items-center justify-between">
    <div className="flex items-center">
      <ExclamationTriangleIcon className="w-5 h-5 mr-3" />
      <span>{error}</span>
    </div>
    {onDismiss && (
      <button onClick={onDismiss} className="text-red-500 hover:text-red-700">
        <XMarkIcon className="w-5 h-5" />
      </button>
    )}
  </div>
)}
```

---

## State Management

### Redux Store Structure

```tsx
interface RootState {
  auth: {
    user: User | null;
    token: string | null;
    isLoading: boolean;
    error: string | null;
  };
  photos: {
    photos: Photo[];
    isLoading: boolean;
    error: string | null;
    currentPage: number;
    totalPhotos: number;
    hasMore: boolean;
    selectedPhotos: string[];
  };
  search: {
    results: Photo[];
    isLoading: boolean;
    error: string | null;
    query: string;
    filters: SearchFilters;
  };
  albums: {
    albums: Album[];
    isLoading: boolean;
    error: string | null;
    currentAlbum: Album | null;
  };
}
```

### Data Flow Patterns

1. **Component → Action → Reducer → Component**
2. **API calls via async thunks**
3. **Optimistic updates for better UX**
4. **Error handling with user feedback**

---

## Responsive Design

### Breakpoints
```css
/* Tailwind CSS breakpoints */
sm: 640px   /* Small devices */
md: 768px   /* Medium devices */
lg: 1024px  /* Large devices */
xl: 1280px  /* Extra large devices */
2xl: 1536px /* 2X Extra large devices */
```

### Grid Layouts
- **Mobile (default):** 2 columns
- **Tablet (md):** 3 columns
- **Desktop (lg):** 4 columns
- **Large Desktop (xl):** 5-6 columns

### Typography Scale
```css
/* Heading sizes */
h1: text-4xl (36px)
h2: text-2xl (24px)
h3: text-xl (20px)
h4: text-lg (18px)

/* Body text */
body: text-base (16px)
small: text-sm (14px)
tiny: text-xs (12px)
```

---

## Accessibility Features

### ARIA Labels
- All interactive elements have proper labels
- Form inputs have associated labels
- Button purposes are clearly described

### Keyboard Navigation
- Tab order follows logical flow
- Enter key activates primary actions
- Escape key closes dialogs
- Arrow keys navigate grids

### Screen Reader Support
- Semantic HTML structure
- Alt text for all images
- Status announcements for dynamic content

### Color Contrast
- WCAG AA compliance
- High contrast mode support
- Color is not the only indicator

---

## Performance Optimizations

### Image Loading
- Lazy loading for off-screen images
- Progressive JPEG support
- Thumbnail generation and caching
- WebP format when supported

### Component Optimization
- React.memo for expensive components
- useMemo for computed values
- useCallback for event handlers
- Virtual scrolling for large lists

### Bundle Optimization
- Code splitting by route
- Dynamic imports for heavy components
- Tree shaking for unused code
- Compression and minification

---

## Theme System

### Color Palette
```css
/* Primary colors */
amber-50: #fffbeb
amber-500: #f59e0b
amber-600: #d97706
orange-500: #f97316
orange-600: #ea580c

/* Neutral colors */
slate-50: #f8fafc
slate-600: #475569
slate-800: #1e293b
slate-900: #0f172a

/* Semantic colors */
red-500: #ef4444 (error)
green-500: #10b981 (success)
blue-500: #3b82f6 (info)
yellow-500: #eab308 (warning)
```

### Dark Mode
- Automatic system preference detection
- Manual toggle in settings
- Smooth transitions between themes
- Consistent contrast ratios

---

## Animation Guidelines

### Transition Durations
- **Fast:** 150ms (hover states)
- **Normal:** 300ms (component changes)
- **Slow:** 500ms (page transitions)

### Easing Functions
- **ease-in-out:** Default for most animations
- **ease-out:** For appearing elements
- **ease-in:** For disappearing elements

### Animation Principles
- Respect user's motion preferences
- Provide visual feedback for interactions
- Maintain 60fps performance
- Use hardware acceleration when possible

---

## Error States

### Network Errors
- Retry buttons with exponential backoff
- Offline mode indicators
- Cached content when available

### Validation Errors
- Real-time field validation
- Clear error messages
- Focus management for corrections

### Empty States
- Helpful illustrations
- Clear next steps
- Onboarding guidance

---

## Testing Considerations

### Component Testing
- Props validation
- Event handling
- State changes
- Accessibility compliance

### Integration Testing
- API integration
- Redux state management
- Route navigation
- File upload flows

### Visual Testing
- Cross-browser compatibility
- Responsive design validation
- Theme consistency
- Animation performance