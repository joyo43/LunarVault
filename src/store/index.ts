import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import photosReducer from './slices/photosSlice';
import searchReducer from './slices/searchSlice';
import albumsReducer from './slices/albumsSlice';
import systemReducer from './slices/systemSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    photos: photosReducer,
    search: searchReducer,
    albums: albumsReducer,
    system: systemReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;