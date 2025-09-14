import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';

import { store } from './store';
import { useAppSelector } from './store/hooks';
import { ThemeProvider } from './contexts/ThemeContext';
import LoginPage from './components/auth/LoginPage';
import RegisterPage from './components/auth/RegisterPage';
import Dashboard from './components/pages/Dashboard';
import PhotosPage from './components/pages/PhotosPage';
import SearchPage from './components/pages/SearchPage';
import AlbumsPage from './components/pages/AlbumsPage';
import SettingsPage from './components/pages/SettingsPage';
import PlacesPage from './components/pages/PlacesPage';
import PeoplePage from './components/pages/PeoplePage';
import FavoritesPage from './components/pages/FavoritesPage';

import Layout from './components/layout/Layout';



function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function AppRoutes() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/" /> : <RegisterPage />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/photos" element={<PhotosPage />} />
                  <Route path="/albums" element={<AlbumsPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/places" element={<PlacesPage />} />
                  <Route path="/people" element={<PeoplePage />} />
                  <Route path="/favorites" element={<FavoritesPage />} />
                  <Route path="/settings" element={<SettingsPage />} />

                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <AppRoutes />
      </ThemeProvider>
    </Provider>
  );
}

export default App;
