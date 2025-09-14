import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface Album {
  id: string;
  name: string;
  description?: string;
  coverPhoto?: string;
  photoCount: number;
  createdAt: string;
  updatedAt: string;
  photos?: string[]; // Array of photo IDs
}

export interface AlbumsState {
  albums: Album[];
  selectedAlbum: Album | null;
  loading: boolean;
  error: string | null;
  searchTerm: string;
  sortBy: 'name' | 'date' | 'count';
}

const initialState: AlbumsState = {
  albums: [],
  selectedAlbum: null,
  loading: false,
  error: null,
  searchTerm: '',
  sortBy: 'date',
};

// Async thunks for API calls
export const fetchAlbums = createAsyncThunk(
  'albums/fetchAlbums',
  async (_, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch('/api/albums');
      if (!response.ok) {
        throw new Error('Failed to fetch albums');
      }
      const albums = await response.json();
      return albums;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const createAlbum = createAsyncThunk(
  'albums/createAlbum',
  async (albumData: { name: string; description?: string }, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch('/api/albums', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(albumData),
      });
      if (!response.ok) {
        throw new Error('Failed to create album');
      }
      const album = await response.json();
      return album;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const updateAlbum = createAsyncThunk(
  'albums/updateAlbum',
  async ({ id, ...updateData }: { id: string; name?: string; description?: string }, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch(`/api/albums/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });
      if (!response.ok) {
        throw new Error('Failed to update album');
      }
      const album = await response.json();
      return album;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const deleteAlbum = createAsyncThunk(
  'albums/deleteAlbum',
  async (albumId: string, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch(`/api/albums/${albumId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete album');
      }
      return albumId;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const addPhotosToAlbum = createAsyncThunk(
  'albums/addPhotosToAlbum',
  async ({ albumId, photoIds }: { albumId: string; photoIds: string[] }, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch(`/api/albums/${albumId}/photos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ photoIds }),
      });
      if (!response.ok) {
        throw new Error('Failed to add photos to album');
      }
      const result = await response.json();
      return { albumId, photoIds };
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const removePhotosFromAlbum = createAsyncThunk(
  'albums/removePhotosFromAlbum',
  async ({ albumId, photoIds }: { albumId: string; photoIds: string[] }, { rejectWithValue }) => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch(`/api/albums/${albumId}/photos`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ photoIds }),
      });
      if (!response.ok) {
        throw new Error('Failed to remove photos from album');
      }
      return { albumId, photoIds };
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

const albumsSlice = createSlice({
  name: 'albums',
  initialState,
  reducers: {
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    setSortBy: (state, action: PayloadAction<'name' | 'date' | 'count'>) => {
      state.sortBy = action.payload;
    },
    setSelectedAlbum: (state, action: PayloadAction<Album | null>) => {
      state.selectedAlbum = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    // Local actions for demo purposes (remove when API is implemented)
    addAlbumLocal: (state, action: PayloadAction<Album>) => {
      state.albums.unshift(action.payload);
    },
    removeAlbumLocal: (state, action: PayloadAction<string>) => {
      state.albums = state.albums.filter(album => album.id !== action.payload);
    },
    updateAlbumLocal: (state, action: PayloadAction<Album>) => {
      const index = state.albums.findIndex(album => album.id === action.payload.id);
      if (index !== -1) {
        state.albums[index] = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch albums
      .addCase(fetchAlbums.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAlbums.fulfilled, (state, action) => {
        state.loading = false;
        state.albums = action.payload;
      })
      .addCase(fetchAlbums.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create album
      .addCase(createAlbum.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAlbum.fulfilled, (state, action) => {
        state.loading = false;
        state.albums.unshift(action.payload);
      })
      .addCase(createAlbum.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Update album
      .addCase(updateAlbum.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateAlbum.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.albums.findIndex(album => album.id === action.payload.id);
        if (index !== -1) {
          state.albums[index] = action.payload;
        }
        if (state.selectedAlbum?.id === action.payload.id) {
          state.selectedAlbum = action.payload;
        }
      })
      .addCase(updateAlbum.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Delete album
      .addCase(deleteAlbum.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAlbum.fulfilled, (state, action) => {
        state.loading = false;
        state.albums = state.albums.filter(album => album.id !== action.payload);
        if (state.selectedAlbum?.id === action.payload) {
          state.selectedAlbum = null;
        }
      })
      .addCase(deleteAlbum.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Add photos to album
      .addCase(addPhotosToAlbum.fulfilled, (state, action) => {
        const { albumId, photoIds } = action.payload;
        const album = state.albums.find(a => a.id === albumId);
        if (album) {
          album.photos = [...(album.photos || []), ...photoIds];
          album.photoCount = album.photos.length;
          album.updatedAt = new Date().toISOString().split('T')[0];
        }
      })
      // Remove photos from album
      .addCase(removePhotosFromAlbum.fulfilled, (state, action) => {
        const { albumId, photoIds } = action.payload;
        const album = state.albums.find(a => a.id === albumId);
        if (album && album.photos) {
          album.photos = album.photos.filter(photoId => !photoIds.includes(photoId));
          album.photoCount = album.photos.length;
          album.updatedAt = new Date().toISOString().split('T')[0];
        }
      });
  },
});

export const {
  setSearchTerm,
  setSortBy,
  setSelectedAlbum,
  clearError,
  addAlbumLocal,
  removeAlbumLocal,
  updateAlbumLocal,
} = albumsSlice.actions;

export default albumsSlice.reducer;

// Selectors
export const selectAlbums = (state: { albums: AlbumsState }) => state.albums.albums;
export const selectSelectedAlbum = (state: { albums: AlbumsState }) => state.albums.selectedAlbum;
export const selectAlbumsLoading = (state: { albums: AlbumsState }) => state.albums.loading;
export const selectAlbumsError = (state: { albums: AlbumsState }) => state.albums.error;
export const selectAlbumsSearchTerm = (state: { albums: AlbumsState }) => state.albums.searchTerm;
export const selectAlbumsSortBy = (state: { albums: AlbumsState }) => state.albums.sortBy;

// Filtered and sorted albums selector
export const selectFilteredAlbums = (state: { albums: AlbumsState }) => {
  const { albums, searchTerm, sortBy } = state.albums;
  
  return albums
    .filter(album => 
      album.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      album.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'count':
          return b.photoCount - a.photoCount;
        case 'date':
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });
};