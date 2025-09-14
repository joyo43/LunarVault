import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchPhotos } from '../../store/slices/photosSlice';

// Custom SVG Icons
const HeartIcon = ({ className = "w-6 h-6", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const StarIcon = ({ className = "w-6 h-6", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);

const SearchIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const FilterIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z" />
  </svg>
);

const GridIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

const ListIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
  </svg>
);

const CalendarIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

interface FavoritePhoto {
  id: string;
  filename: string;
  thumbnailUrl: string;
  fullUrl: string;
  dateTaken: string;
  dateAdded: string;
  size: number;
  dimensions: { width: number; height: number };
  location?: string;
  tags: string[];
  isFavorite: boolean;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'dateAdded' | 'dateTaken' | 'filename' | 'size';
type FilterBy = 'all' | 'thisWeek' | 'thisMonth' | 'thisYear';

const FavoritesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortBy>('dateAdded');
  const [filterBy, setFilterBy] = useState<FilterBy>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<FavoritePhoto | null>(null);
  const dispatch = useAppDispatch();
  const { photos, isLoading } = useAppSelector((state) => state.photos);

  useEffect(() => {
    dispatch(fetchPhotos({ page: 1, limit: 100 }));
  }, [dispatch]);

  // Mock favorite photos data - in a real app, this would come from the backend
  const mockFavoritePhotos: FavoritePhoto[] = [
    {
      id: '1',
      filename: 'sunset_beach.jpg',
      thumbnailUrl: '/api/photos/1/thumbnail',
      fullUrl: '/api/photos/1/full',
      dateTaken: '2024-01-15T18:30:00Z',
      dateAdded: '2024-01-16T10:00:00Z',
      size: 2048576,
      dimensions: { width: 1920, height: 1080 },
      location: 'Malibu Beach, CA',
      tags: ['sunset', 'beach', 'ocean'],
      isFavorite: true
    },
    {
      id: '2',
      filename: 'mountain_hike.jpg',
      thumbnailUrl: '/api/photos/2/thumbnail',
      fullUrl: '/api/photos/2/full',
      dateTaken: '2024-01-10T14:20:00Z',
      dateAdded: '2024-01-11T09:15:00Z',
      size: 3145728,
      dimensions: { width: 2560, height: 1440 },
      location: 'Rocky Mountains, CO',
      tags: ['mountain', 'hiking', 'nature'],
      isFavorite: true
    },
    {
      id: '3',
      filename: 'family_dinner.jpg',
      thumbnailUrl: '/api/photos/3/thumbnail',
      fullUrl: '/api/photos/3/full',
      dateTaken: '2024-01-08T19:45:00Z',
      dateAdded: '2024-01-09T08:30:00Z',
      size: 1572864,
      dimensions: { width: 1600, height: 1200 },
      tags: ['family', 'dinner', 'celebration'],
      isFavorite: true
    },
    {
      id: '4',
      filename: 'city_skyline.jpg',
      thumbnailUrl: '/api/photos/4/thumbnail',
      fullUrl: '/api/photos/4/full',
      dateTaken: '2024-01-05T20:15:00Z',
      dateAdded: '2024-01-06T11:45:00Z',
      size: 2621440,
      dimensions: { width: 2048, height: 1365 },
      location: 'New York City, NY',
      tags: ['city', 'skyline', 'night'],
      isFavorite: true
    },
    {
      id: '5',
      filename: 'garden_flowers.jpg',
      thumbnailUrl: '/api/photos/5/thumbnail',
      fullUrl: '/api/photos/5/full',
      dateTaken: '2024-01-03T11:30:00Z',
      dateAdded: '2024-01-04T16:20:00Z',
      size: 1048576,
      dimensions: { width: 1280, height: 960 },
      tags: ['flowers', 'garden', 'spring'],
      isFavorite: true
    }
  ];

  const filteredPhotos = mockFavoritePhotos.filter(photo => {
    const matchesSearch = photo.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         photo.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
                         (photo.location && photo.location.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;

    const now = new Date();
    const photoDate = new Date(photo.dateAdded);
    
    switch (filterBy) {
      case 'thisWeek':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return photoDate >= weekAgo;
      case 'thisMonth':
        return photoDate.getMonth() === now.getMonth() && photoDate.getFullYear() === now.getFullYear();
      case 'thisYear':
        return photoDate.getFullYear() === now.getFullYear();
      default:
        return true;
    }
  });

  const sortedPhotos = [...filteredPhotos].sort((a, b) => {
    switch (sortBy) {
      case 'dateAdded':
        return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
      case 'dateTaken':
        return new Date(b.dateTaken).getTime() - new Date(a.dateTaken).getTime();
      case 'filename':
        return a.filename.localeCompare(b.filename);
      case 'size':
        return b.size - a.size;
      default:
        return 0;
    }
  });

  const toggleFavorite = (photoId: string) => {
    // In a real app, this would update the backend
    console.log('Toggle favorite for photo:', photoId);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const PhotoCard: React.FC<{ photo: FavoritePhoto }> = ({ photo }) => (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group cursor-pointer border border-white/50 dark:border-slate-700/50 hover:scale-105">
      <div className="aspect-square bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 dark:from-amber-900/30 dark:via-yellow-900/20 dark:to-orange-900/30 relative overflow-hidden">
        <div className="w-full h-full bg-gradient-to-br from-amber-200/50 to-yellow-200/50 dark:from-amber-800/20 dark:to-yellow-800/20 flex items-center justify-center">
          <div className="text-amber-600 dark:text-amber-400 text-sm font-medium">
            {photo.filename}
          </div>
        </div>
        
        {/* Favorite button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(photo.id);
          }}
          className="absolute top-3 right-3 p-2 rounded-xl bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-red-500 hover:text-white shadow-lg hover:scale-110"
        >
          <HeartIcon className="w-4 h-4" filled={photo.isFavorite} />
        </button>
        
        {/* Star indicator */}
        <div className="absolute top-3 left-3 p-1 bg-amber-500 rounded-xl shadow-lg">
          <StarIcon className="w-4 h-4 text-white" filled />
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-2 truncate">
          {photo.filename}
        </h3>
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-3">
          <span className="font-medium">{formatFileSize(photo.size)}</span>
          <span className="font-medium">{photo.dimensions.width}×{photo.dimensions.height}</span>
        </div>
        {photo.location && (
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 truncate flex items-center">
            <span className="mr-1">📍</span> {photo.location}
          </p>
        )}
        <div className="flex flex-wrap gap-1">
          {photo.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="px-2 py-1 bg-gradient-to-r from-amber-100 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/30 text-amber-700 dark:text-amber-300 text-xs rounded-full font-medium border border-amber-200 dark:border-amber-800">
              {tag}
            </span>
          ))}
          {photo.tags.length > 2 && (
            <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs rounded-full font-medium">
              +{photo.tags.length - 2}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  const PhotoListItem: React.FC<{ photo: FavoritePhoto }> = ({ photo }) => (
    <div className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-6 group cursor-pointer border border-white/50 dark:border-slate-700/50 hover:scale-[1.02]">
      <div className="flex items-center space-x-6">
        <div className="w-20 h-20 bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 dark:from-amber-900/30 dark:via-yellow-900/20 dark:to-orange-900/30 rounded-2xl flex items-center justify-center flex-shrink-0 relative shadow-lg">
          <div className="text-amber-600 dark:text-amber-400 text-xs text-center font-medium">
            IMG
          </div>
          <div className="absolute -top-2 -right-2 p-1 bg-amber-500 rounded-xl shadow-lg">
            <StarIcon className="w-4 h-4 text-white" filled />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-2 truncate text-lg">
            {photo.filename}
          </h3>
          <div className="flex items-center space-x-6 text-sm text-slate-500 dark:text-slate-400 mb-3">
            <span className="font-medium">{formatFileSize(photo.size)}</span>
            <span className="font-medium">{photo.dimensions.width}×{photo.dimensions.height}</span>
            <span className="font-medium">{new Date(photo.dateTaken).toLocaleDateString()}</span>
          </div>
          {photo.location && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-3 flex items-center">
              <span className="mr-2">📍</span> {photo.location}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {photo.tags.map((tag) => (
              <span key={tag} className="px-3 py-1 bg-gradient-to-r from-amber-100 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/30 text-amber-700 dark:text-amber-300 text-sm rounded-full font-medium border border-amber-200 dark:border-amber-800">
                {tag}
              </span>
            ))}
          </div>
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(photo.id);
          }}
          className="p-3 rounded-xl bg-white/70 dark:bg-slate-700/70 backdrop-blur-sm hover:bg-red-500 hover:text-white transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-lg hover:scale-110"
        >
          <HeartIcon className="w-5 h-5" filled={photo.isFavorite} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-slate-900 dark:via-slate-800/50 dark:to-indigo-900/20">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-white/20 dark:border-slate-700/50 rounded-2xl mb-8 p-6 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-600 via-yellow-500 to-orange-500 dark:from-amber-400 dark:via-yellow-300 dark:to-orange-400 bg-clip-text text-transparent mb-2">
                Favorites
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Your starred photos and cherished memories
              </p>
            </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <button
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                className="p-3 rounded-xl bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-800 transition-all duration-200 shadow-lg hover:shadow-xl border border-white/50 dark:border-slate-700/50"
              >
                {viewMode === 'grid' ? <ListIcon className="w-5 h-5" /> : <GridIcon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <SearchIcon className="w-5 h-5 text-slate-400 dark:text-slate-500" />
            </div>
            <input
              type="text"
              placeholder="Search favorites..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm border border-white/50 dark:border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 shadow-lg hover:shadow-xl transition-all duration-200"
            />
          </div>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="px-6 py-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm border border-white/50 dark:border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 text-slate-900 dark:text-white shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <option value="dateAdded">Sort by Date Added</option>
            <option value="dateTaken">Sort by Date Taken</option>
            <option value="filename">Sort by Filename</option>
            <option value="size">Sort by Size</option>
          </select>
          
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value as FilterBy)}
            className="px-6 py-4 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm border border-white/50 dark:border-slate-700/50 rounded-2xl focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500/50 text-slate-900 dark:text-white shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <option value="all">All Time</option>
            <option value="thisWeek">This Week</option>
            <option value="thisMonth">This Month</option>
            <option value="thisYear">This Year</option>
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-amber-50 to-yellow-100 dark:from-amber-900/20 dark:to-yellow-900/20 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50 dark:border-amber-800/30">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-yellow-500 rounded-xl shadow-lg">
                <StarIcon className="w-6 h-6 text-white" filled />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-400 dark:to-yellow-400 bg-clip-text text-transparent">Total Favorites</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">{mockFavoritePhotos.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50 dark:border-blue-800/30">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl shadow-lg">
                <CalendarIcon className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">This Month</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">
                  {mockFavoritePhotos.filter(p => {
                    const now = new Date();
                    const photoDate = new Date(p.dateAdded);
                    return photoDate.getMonth() === now.getMonth() && photoDate.getFullYear() === now.getFullYear();
                  }).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-900/20 dark:to-pink-900/20 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50 dark:border-purple-800/30">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2h4a1 1 0 011 1v1a1 1 0 01-1 1v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a1 1 0 01-1-1V5a1 1 0 011-1h4zM9 3v1h6V3H9z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400 bg-clip-text text-transparent">Total Size</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">
                  {formatFileSize(mockFavoritePhotos.reduce((sum, p) => sum + p.size, 0))}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-green-100 dark:from-emerald-900/20 dark:to-green-900/20 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50 dark:border-emerald-800/30">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold bg-gradient-to-r from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400 bg-clip-text text-transparent">Filtered</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">{sortedPhotos.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-200 dark:border-amber-800"></div>
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent absolute top-0 left-0"></div>
              </div>
            </div>
          ) : sortedPhotos.length === 0 ? (
            <div className="text-center py-20">
              <div className="bg-gradient-to-br from-amber-100 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/30 rounded-3xl p-8 max-w-md mx-auto backdrop-blur-sm border border-amber-200 dark:border-amber-800">
                <StarIcon className="w-20 h-20 text-amber-400 dark:text-amber-500 mx-auto mb-6" />
                <h3 className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-400 dark:to-yellow-400 bg-clip-text text-transparent mb-4">
                  {searchQuery || filterBy !== 'all' ? 'No favorites found' : 'No favorites yet'}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-lg">
                  {searchQuery || filterBy !== 'all'
                    ? 'Try adjusting your search or filter criteria'
                    : 'Star your favorite photos to see them here'
                  }
                </p>
              </div>
            </div>
          ) : (
            <div>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-6">
                  {sortedPhotos.map((photo) => (
                    <PhotoCard key={photo.id} photo={photo} />
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  {sortedPhotos.map((photo) => (
                    <PhotoListItem key={photo.id} photo={photo} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FavoritesPage;