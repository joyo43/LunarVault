import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000';

export interface Photo {
  id: number;
  filename: string;
  file_path: string;
  file_hash: string;
  file_size: number;
  mime_type: string;
  thumbnail_path: string | null;
  created_at: string;
  updated_at: string;
  is_favorite?: boolean;
}

interface PhotosState {
  photos: Photo[];
  isLoading: boolean;
  error: string | null;
  currentPage: number;
  totalPhotos: number;
  hasMore: boolean;
  selectedPhotos: string[];
}

interface PhotosResponse {
  photos: Photo[];
  total: number;
  page: number;
}

interface FetchPhotosParams {
  page?: number;
  limit?: number;
}

const initialState: PhotosState = {
  photos: [],
  isLoading: false,
  error: null,
  currentPage: 1,
  totalPhotos: 0,
  hasMore: true,
  selectedPhotos: [],
};

// Async thunks
export const fetchPhotos = createAsyncThunk<PhotosResponse, FetchPhotosParams>(
  'photos/fetchPhotos',
  async ({ page = 1, limit = 20 }, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { auth: { token: string | null } };
      const token = state.auth.token;
      
      const response = await axios.get(`${API_BASE_URL}/api/photos`, {
        params: { page, limit },
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch photos');
    }
  }
);

export const uploadPhoto = createAsyncThunk<Photo, File>(
  'photos/uploadPhoto',
  async (file, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { auth: { token: string | null } };
      const token = state.auth.token;
      
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await axios.post(`${API_BASE_URL}/api/photos/upload`, formData, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload photo');
    }
  }
);

export const toggleFavorite = createAsyncThunk<Photo, number>(
  'photos/toggleFavorite',
  async (photoId, { rejectWithValue }) => {
    try {
      const response = await axios.patch(`${API_BASE_URL}/api/photos/${photoId}/favorite`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to toggle favorite');
    }
  }
);

export const deletePhoto = createAsyncThunk<number, number>(
  'photos/deletePhoto',
  async (photoId, { rejectWithValue, getState }) => {
    try {
      const state = getState() as any;
      const token = state.auth?.token;
      
      await axios.delete(`${API_BASE_URL}/api/photos/${photoId}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      return photoId;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete photo');
    }
  }
);

const photosSlice = createSlice({
  name: 'photos',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetPhotos: (state) => {
      state.photos = [];
      state.currentPage = 1;
      state.hasMore = true;
      state.selectedPhotos = [];
    },
    selectPhoto: (state, action: PayloadAction<string>) => {
      const photoId = action.payload;
      if (!state.selectedPhotos.includes(photoId)) {
        state.selectedPhotos.push(photoId);
      }
    },
    deselectPhoto: (state, action: PayloadAction<string>) => {
      const photoId = action.payload;
      state.selectedPhotos = state.selectedPhotos.filter(id => id !== photoId);
    },
    togglePhotoSelection: (state, action: PayloadAction<string>) => {
      const photoId = action.payload;
      if (state.selectedPhotos.includes(photoId)) {
        state.selectedPhotos = state.selectedPhotos.filter(id => id !== photoId);
      } else {
        state.selectedPhotos.push(photoId);
      }
    },
    selectAllPhotos: (state) => {
      state.selectedPhotos = state.photos.map(photo => photo.id.toString());
    },
    clearSelection: (state) => {
      state.selectedPhotos = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch photos
      .addCase(fetchPhotos.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPhotos.fulfilled, (state, action: PayloadAction<PhotosResponse>) => {
        state.isLoading = false;
        const { photos, total, page } = action.payload;
        
        if (page === 1) {
          state.photos = photos;
        } else {
          state.photos = [...state.photos, ...photos];
        }
        
        state.currentPage = page;
        state.totalPhotos = total;
        state.hasMore = state.photos.length < total;
      })
      .addCase(fetchPhotos.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Upload photo
      .addCase(uploadPhoto.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(uploadPhoto.fulfilled, (state, action: PayloadAction<Photo>) => {
        state.isLoading = false;
        const uploadedPhoto = action.payload;
        
        // Check if photo already exists in the array (duplicate detection)
        const existingIndex = state.photos.findIndex(photo => photo.id === uploadedPhoto.id);
        
        if (existingIndex === -1) {
          // Photo doesn't exist, add it to the beginning of the array
          state.photos = [uploadedPhoto, ...state.photos];
          state.totalPhotos += 1;
        }
        // If photo exists, do nothing (it's a duplicate returned by backend)
      })
      .addCase(uploadPhoto.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Toggle favorite
      .addCase(toggleFavorite.fulfilled, (state, action: PayloadAction<Photo>) => {
        const updatedPhoto = action.payload;
        const index = state.photos.findIndex(photo => photo.id === updatedPhoto.id);
        if (index !== -1) {
          state.photos[index] = updatedPhoto;
        }
      })
      .addCase(toggleFavorite.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Delete photo
      .addCase(deletePhoto.fulfilled, (state, action: PayloadAction<number>) => {
        const photoId = action.payload;
        state.photos = state.photos.filter(photo => photo.id !== photoId);
        state.totalPhotos -= 1;
        state.selectedPhotos = state.selectedPhotos.filter(id => id !== photoId.toString());
      })
      .addCase(deletePhoto.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { 
  clearError, 
  resetPhotos, 
  selectPhoto, 
  deselectPhoto, 
  togglePhotoSelection, 
  selectAllPhotos, 
  clearSelection 
} = photosSlice.actions;

export default photosSlice.reducer;