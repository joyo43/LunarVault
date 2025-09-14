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
  detected_objects?: string[];
  has_faces?: boolean;
  location?: string;
  gps_latitude?: number;
  gps_longitude?: number;
}

export interface SearchFilters {
  dateFrom?: string;
  dateTo?: string;
  location?: string;
  fileType?: string;
  minSize?: number;
  maxSize?: number;
  hasLocation?: boolean;
  hasFaces?: boolean;
}

interface SearchState {
  results: Photo[];
  isLoading: boolean;
  error: string | null;
  query: string;
  hasSearched: boolean;
  filters: SearchFilters;
}

interface SearchParams {
  query: string;
  filters?: SearchFilters;
  limit?: number;
  offset?: number;
}

interface ObjectSearchParams {
  objects: string[];
  filters?: SearchFilters;
  limit?: number;
  offset?: number;
}

interface SearchResponse {
  photos: Photo[];
  total: number;
}

const initialState: SearchState = {
  results: [],
  isLoading: false,
  error: null,
  query: '',
  hasSearched: false,
  filters: {},
};

// Async thunks
export const searchPhotos = createAsyncThunk<SearchResponse, SearchParams>(
  'search/searchPhotos',
  async ({ query, filters, limit = 20, offset = 0 }, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { auth: { token: string | null } };
      const token = state.auth.token;
      
      const params: any = { query, limit, offset };
      
      // Add filters to params if they exist
      if (filters) {
        if (filters.dateFrom) params.dateFrom = filters.dateFrom;
        if (filters.dateTo) params.dateTo = filters.dateTo;
        if (filters.location) params.location = filters.location;
        if (filters.fileType && filters.fileType !== 'all') params.fileType = filters.fileType;
        if (filters.minSize) params.minSize = filters.minSize;
        if (filters.maxSize) params.maxSize = filters.maxSize;
        if (filters.hasLocation) params.hasLocation = filters.hasLocation;
        if (filters.hasFaces) params.hasFaces = filters.hasFaces;
      }
      
      const response = await axios.get(`${API_BASE_URL}/api/search/photos`, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Search failed');
    }
  }
);

export const searchByObjects = createAsyncThunk<SearchResponse, ObjectSearchParams>(
  'search/searchByObjects',
  async ({ objects, filters, limit = 20, offset = 0 }, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { auth: { token: string | null } };
      const token = state.auth.token;
      
      const params: any = {
        objects: objects.join(','),
        limit,
        offset
      };
      
      // Add filter parameters if they exist
      if (filters) {
        if (filters.dateFrom) params.dateFrom = filters.dateFrom;
        if (filters.dateTo) params.dateTo = filters.dateTo;
        if (filters.location) params.location = filters.location;
        if (filters.fileType && filters.fileType !== 'all') params.fileType = filters.fileType;
        if (filters.minSize) params.minSize = filters.minSize;
        if (filters.maxSize) params.maxSize = filters.maxSize;
        if (filters.hasLocation) params.hasLocation = filters.hasLocation;
        if (filters.hasFaces) params.hasFaces = filters.hasFaces;
      }
      
      const response = await axios.get(`${API_BASE_URL}/api/search/objects`, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Object search failed');
    }
  }
);

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    clearSearch: (state) => {
      state.results = [];
      state.query = '';
      state.error = null;
      state.hasSearched = false;
      state.filters = {};
    },
    setQuery: (state, action: PayloadAction<string>) => {
      state.query = action.payload;
    },
    setFilters: (state, action: PayloadAction<SearchFilters>) => {
      state.filters = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    clearSearchResults: (state) => {
      state.results = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Search photos
      .addCase(searchPhotos.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchPhotos.fulfilled, (state, action: PayloadAction<SearchResponse>) => {
        state.isLoading = false;
        state.results = action.payload.photos;
        state.hasSearched = true;
      })
      .addCase(searchPhotos.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.hasSearched = true;
      })
      // Search by objects
      .addCase(searchByObjects.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchByObjects.fulfilled, (state, action: PayloadAction<SearchResponse>) => {
        state.isLoading = false;
        state.results = action.payload.photos;
        state.hasSearched = true;
      })
      .addCase(searchByObjects.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.hasSearched = true;
      });
  },
});

export const { clearSearch, setQuery, setFilters, clearError, clearSearchResults } = searchSlice.actions;
export default searchSlice.reducer;