import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { systemApi } from '../../lib/api';

export interface ServiceStatus {
  status: string;
  message: string;
}

export interface StorageStatus {
  status: string;
  message: string;
  available_space_gb?: number;
  used_space_gb?: number;
}

export interface SystemStatus {
  photo_processing: ServiceStatus;
  object_detection: ServiceStatus;
  search_index: ServiceStatus;
  storage: StorageStatus;
  database: ServiceStatus;
}

interface SystemState {
  status: SystemStatus | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

const initialState: SystemState = {
  status: null,
  isLoading: false,
  error: null,
  lastUpdated: null,
};

// Async thunk to fetch system status
export const fetchSystemStatus = createAsyncThunk(
  'system/fetchStatus',
  async (_, { rejectWithValue }) => {
    try {
      const response = await systemApi.getStatus();
      return response as SystemStatus;
    } catch (error: any) {
      return rejectWithValue(
        error.message || 'Failed to fetch system status'
      );
    }
  }
);

const systemSlice = createSlice({
  name: 'system',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    resetSystemState: (state) => {
      state.status = null;
      state.isLoading = false;
      state.error = null;
      state.lastUpdated = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSystemStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSystemStatus.fulfilled, (state, action: PayloadAction<SystemStatus>) => {
        state.isLoading = false;
        state.status = action.payload;
        state.lastUpdated = Date.now();
        state.error = null;
      })
      .addCase(fetchSystemStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, resetSystemState } = systemSlice.actions;
export default systemSlice.reducer;

// Selectors
export const selectSystemStatus = (state: { system: SystemState }) => state.system.status;
export const selectSystemLoading = (state: { system: SystemState }) => state.system.isLoading;
export const selectSystemError = (state: { system: SystemState }) => state.system.error;
export const selectSystemLastUpdated = (state: { system: SystemState }) => state.system.lastUpdated;

// Helper function to get status color
export const getStatusColor = (status: string): string => {
  switch (status.toLowerCase()) {
    case 'online':
    case 'connected':
    case 'available':
    case 'updated':
      return 'green';
    case 'ready':
      return 'blue';
    case 'warning':
      return 'yellow';
    case 'error':
    case 'offline':
      return 'red';
    default:
      return 'gray';
  }
};

// Helper function to get status icon
export const getStatusIcon = (status: string): string => {
  switch (status.toLowerCase()) {
    case 'online':
    case 'connected':
    case 'available':
    case 'updated':
      return '●'; // Green dot
    case 'ready':
      return '●'; // Blue dot
    case 'warning':
      return '⚠'; // Warning triangle
    case 'error':
    case 'offline':
      return '●'; // Red dot
    default:
      return '●'; // Gray dot
  }
};