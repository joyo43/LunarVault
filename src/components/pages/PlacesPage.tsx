import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchPhotos } from '../../store/slices/photosSlice';

// Custom SVG Icons
const MapPinIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const GlobeIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const SearchIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const ViewGridIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

interface Location {
  id: string;
  name: string;
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
  photoCount: number;
  thumbnailUrl?: string;
  lastVisited: string;
}

const PlacesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const dispatch = useAppDispatch();
  const { photos, isLoading } = useAppSelector((state) => state.photos);

  useEffect(() => {
    dispatch(fetchPhotos({ page: 1, limit: 100 }));
  }, [dispatch]);

  // Mock locations data - in a real app, this would come from photo EXIF data
  const mockLocations: Location[] = [
    {
      id: '1',
      name: 'Central Park',
      city: 'New York',
      country: 'United States',
      latitude: 40.7829,
      longitude: -73.9654,
      photoCount: 24,
      lastVisited: '2024-01-15'
    },
    {
      id: '2',
      name: 'Eiffel Tower',
      city: 'Paris',
      country: 'France',
      latitude: 48.8584,
      longitude: 2.2945,
      photoCount: 18,
      lastVisited: '2023-12-20'
    },
    {
      id: '3',
      name: 'Tokyo Station',
      city: 'Tokyo',
      country: 'Japan',
      latitude: 35.6812,
      longitude: 139.7671,
      photoCount: 32,
      lastVisited: '2024-01-08'
    },
    {
      id: '4',
      name: 'Sydney Opera House',
      city: 'Sydney',
      country: 'Australia',
      latitude: -33.8568,
      longitude: 151.2153,
      photoCount: 15,
      lastVisited: '2023-11-30'
    }
  ];

  const filteredLocations = mockLocations.filter(location =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const LocationCard: React.FC<{ location: Location }> = ({ location }) => (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-blue-500/5 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 overflow-hidden group cursor-pointer border border-white/20 dark:border-slate-700/50 hover:scale-105">
      <div className="aspect-video bg-gradient-to-br from-blue-100/50 to-purple-100/50 dark:from-blue-900/20 dark:to-purple-900/20 flex items-center justify-center relative overflow-hidden">
        {location.thumbnailUrl ? (
          <img 
            src={location.thumbnailUrl} 
            alt={location.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="flex flex-col items-center text-slate-400 dark:text-slate-500">
            <MapPinIcon className="w-12 h-12 mb-2 group-hover:scale-110 transition-transform duration-300" />
            <span className="text-sm font-medium">{location.photoCount} photos</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>
      <div className="p-5">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-lg">
          {location.name}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
          {location.city}, {location.country}
        </p>
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium">{location.photoCount} photos</span>
          <span>Last visited {new Date(location.lastVisited).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );

  const LocationListItem: React.FC<{ location: Location }> = ({ location }) => (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl shadow-xl shadow-blue-500/5 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 p-6 cursor-pointer group border border-white/20 dark:border-slate-700/50 hover:scale-[1.02]">
      <div className="flex items-center space-x-6">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-100/50 to-purple-100/50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden">
          {location.thumbnailUrl ? (
            <img 
              src={location.thumbnailUrl} 
              alt={location.name}
              className="w-full h-full object-cover rounded-2xl group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <MapPinIcon className="w-10 h-10 text-slate-400 dark:text-slate-500 group-hover:scale-110 transition-transform duration-300" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-xl mb-1">
            {location.name}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
            {location.city}, {location.country}
          </p>
          <div className="flex items-center space-x-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">{location.photoCount} photos</span>
            <span>Last visited {new Date(location.lastVisited).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button className="p-3 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-all duration-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl">
            <GlobeIcon className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-900 dark:via-slate-800/50 dark:to-slate-900">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 p-6 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50 shadow-xl shadow-blue-500/5">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              Places
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-lg">
              Explore your photos by location
            </p>
          </div>
          <div className="flex items-center space-x-3 mt-4 sm:mt-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-3 rounded-xl transition-all duration-200 shadow-lg ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-blue-500/25 scale-105'
                  : 'bg-white/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:shadow-xl hover:scale-105 backdrop-blur-sm'
              }`}
            >
              <ViewGridIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-3 rounded-xl transition-all duration-200 shadow-lg ${
                viewMode === 'list'
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-blue-500/25 scale-105'
                  : 'bg-white/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:shadow-xl hover:scale-105 backdrop-blur-sm'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <SearchIcon className="w-5 h-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search places..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 shadow-xl shadow-blue-500/5 transition-all duration-200 hover:shadow-2xl hover:shadow-blue-500/10"
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-blue-500/5 border border-white/20 dark:border-slate-700/50 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <MapPinIcon className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Places</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{mockLocations.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-green-500/5 border border-white/20 dark:border-slate-700/50 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg">
                <GlobeIcon className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Countries</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  {new Set(mockLocations.map(l => l.country)).size}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-xl shadow-purple-500/5 border border-white/20 dark:border-slate-700/50 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Photos</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  {mockLocations.reduce((sum, l) => sum + l.photoCount, 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500/20 border-t-blue-500"></div>
          </div>
        ) : filteredLocations.length === 0 ? (
          <div className="text-center py-16 bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-white/20 dark:border-slate-700/50">
            <MapPinIcon className="w-20 h-20 text-slate-400 dark:text-slate-500 mx-auto mb-6" />
            <h3 className="text-2xl font-semibold bg-gradient-to-r from-slate-600 to-slate-800 dark:from-slate-300 dark:to-slate-100 bg-clip-text text-transparent mb-3">
              {searchQuery ? 'No places found' : 'No places yet'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-lg max-w-md mx-auto">
              {searchQuery 
                ? 'Try adjusting your search terms'
                : 'Upload photos with location data to see places here'
              }
            </p>
          </div>
        ) : (
          <div className={viewMode === 'grid' 
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8'
            : 'space-y-6'
          }>
            {filteredLocations.map((location) => 
              viewMode === 'grid' 
                ? <LocationCard key={location.id} location={location} />
                : <LocationListItem key={location.id} location={location} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlacesPage;