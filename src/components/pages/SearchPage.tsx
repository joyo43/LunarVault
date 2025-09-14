import React, { useState } from 'react';

// Custom SVG Icons
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const FilterIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z" />
  </svg>
);

const ClearIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const LocationIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const FileIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { searchPhotos, searchByObjects, clearSearchResults } from '../../store/slices/searchSlice';
import type { Photo } from '../../store/slices/searchSlice';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`search-tabpanel-${index}`}
      aria-labelledby={`search-tab-${index}`}
      {...other}
    >
      {value === index && <div className="pt-6">{children}</div>}
    </div>
  );
}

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

const SearchPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [textQuery, setTextQuery] = useState('');
  const [selectedObjects, setSelectedObjects] = useState<string[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    dateFrom: '',
    dateTo: '',
    location: '',
    fileType: 'all',
    minSize: 0,
    maxSize: 100,
    hasLocation: false,
    hasFaces: false
  });
  const dispatch = useAppDispatch();
  const { results, isLoading, error } = useAppSelector((state: any) => state.search);

  // Common object categories for suggestions
  const commonObjects = [
    'person', 'car', 'dog', 'cat', 'bird', 'tree', 'flower', 'building',
    'mountain', 'beach', 'sunset', 'food', 'book', 'computer', 'phone',
    'bicycle', 'motorcycle', 'airplane', 'boat', 'train', 'bus', 'truck',
    'chair', 'table', 'bed', 'sofa', 'tv', 'laptop', 'mouse', 'keyboard',
    'bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
    'sandwich', 'orange', 'broccoli', 'carrot', 'pizza', 'donut', 'cake'
  ];



  const handleTextSearch = () => {
    if (textQuery.trim()) {
      dispatch(searchPhotos({ query: textQuery.trim(), filters }));
    }
  };

  const handleObjectSearch = () => {
    if (selectedObjects.length > 0) {
      dispatch(searchByObjects({ objects: selectedObjects, filters }));
    }
  };

  const handleClearResults = () => {
    dispatch(clearSearchResults());
    setTextQuery('');
    setSelectedObjects([]);
    setFilters({
      dateFrom: '',
      dateTo: '',
      location: '',
      fileType: 'all',
      minSize: 0,
      maxSize: 100,
      hasLocation: false,
      hasFaces: false
    });
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (tabValue === 0) {
        handleTextSearch();
      } else {
        handleObjectSearch();
      }
    }
  };

  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const hasActiveFilters = () => {
    return filters.dateFrom || filters.dateTo || filters.location || 
           filters.fileType !== 'all' || filters.hasLocation || filters.hasFaces;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 dark:from-gray-900 dark:via-blue-900/10 dark:to-indigo-900/20">
      <div className="container mx-auto px-4 py-6">
        <div className="space-y-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-indigo-600/10 rounded-3xl blur-3xl"></div>
            <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-3xl p-8 border border-white/20 dark:border-gray-700/30 shadow-xl shadow-blue-500/10">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-3">
                Search Photos
              </h1>
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                Find your photos using AI-powered natural language search or object detection
              </p>
            </div>
          </div>

          <div className="bg-white/90 dark:bg-gray-800/90 rounded-2xl shadow-xl shadow-blue-500/10 border border-white/20 dark:border-gray-700/30 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">Search Your Photos</h2>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`inline-flex items-center px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 shadow-lg ${
                    showAdvancedFilters || hasActiveFilters()
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-blue-500/25 hover:shadow-blue-500/40 transform hover:scale-105'
                      : 'bg-white/80 dark:bg-gray-700/80 text-gray-700 dark:text-gray-300 border border-gray-200/60 dark:border-gray-600/60 hover:bg-white dark:hover:bg-gray-700 shadow-gray-200/50 dark:shadow-gray-800/50 backdrop-blur-sm'
                  }`}
                >
                  <FilterIcon />
                  <span className="ml-2">Filters</span>
                  {hasActiveFilters() && (
                    <span className="ml-2 w-2 h-2 bg-white rounded-full animate-pulse"></span>
                  )}
                </button>
                {results.length > 0 && (
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400 bg-white/60 dark:bg-gray-700/60 px-3 py-1.5 rounded-lg backdrop-blur-sm">
                    {results.length} results
                  </div>
                )}
              </div>
            </div>
            <div className="border-b border-gray-200/60 dark:border-gray-700/60">
            <nav className="flex space-x-8" aria-label="search tabs">
              <button
                onClick={() => setTabValue(0)}
                className={`py-4 px-2 border-b-2 font-semibold text-sm transition-all duration-200 ${
                  tabValue === 0
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 rounded-t-lg'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50/50 dark:hover:bg-gray-700/30 rounded-t-lg'
                }`}
              >
                Natural Language Search
              </button>
              <button
                onClick={() => setTabValue(1)}
                className={`py-4 px-2 border-b-2 font-semibold text-sm transition-all duration-200 ${
                  tabValue === 1
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/20 rounded-t-lg'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50/50 dark:hover:bg-gray-700/30 rounded-t-lg'
                }`}
              >
                Object Search
              </button>
            </nav>
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="mt-6 p-6 bg-gradient-to-br from-white/80 to-gray-50/80 dark:from-gray-800/80 dark:to-gray-700/80 rounded-2xl border border-white/30 dark:border-gray-600/30 backdrop-blur-xl shadow-lg shadow-gray-200/50 dark:shadow-gray-900/50">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Date Range */}
                <div className="space-y-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <CalendarIcon />
                    <span className="ml-2">Date Range</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={filters.dateFrom}
                      onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                      className="px-3 py-2.5 border border-gray-200/60 dark:border-gray-600/60 rounded-xl text-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm shadow-sm transition-all duration-200"
                      placeholder="From"
                    />
                    <input
                      type="date"
                      value={filters.dateTo}
                      onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                      className="px-3 py-2.5 border border-gray-200/60 dark:border-gray-600/60 rounded-xl text-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm shadow-sm transition-all duration-200"
                      placeholder="To"
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <LocationIcon />
                    <span className="ml-2">Location</span>
                  </label>
                  <input
                    type="text"
                    value={filters.location}
                    onChange={(e) => handleFilterChange('location', e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-200/60 dark:border-gray-600/60 rounded-xl text-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm shadow-sm transition-all duration-200"
                    placeholder="City, country, or GPS coordinates"
                  />
                </div>

                {/* File Type */}
                <div className="space-y-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
                    <FileIcon />
                    <span className="ml-2">File Type</span>
                  </label>
                  <select
                    value={filters.fileType}
                    onChange={(e) => handleFilterChange('fileType', e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-200/60 dark:border-gray-600/60 rounded-xl text-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm shadow-sm transition-all duration-200"
                  >
                    <option value="all">All Types</option>
                    <option value="image">Images Only</option>
                    <option value="video">Videos Only</option>
                    <option value="jpg">JPEG</option>
                    <option value="png">PNG</option>
                    <option value="raw">RAW Files</option>
                  </select>
                </div>

                {/* File Size Range */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    File Size (MB): {filters.minSize} - {filters.maxSize}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={filters.minSize}
                      onChange={(e) => handleFilterChange('minSize', parseInt(e.target.value))}
                      className="w-full"
                    />
                    <input
                      type="range"
                      min="0"
                      max="1000"
                      value={filters.maxSize}
                      onChange={(e) => handleFilterChange('maxSize', parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>

                {/* Special Filters */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Special Filters</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.hasLocation}
                        onChange={(e) => handleFilterChange('hasLocation', e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Has GPS location</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.hasFaces}
                        onChange={(e) => handleFilterChange('hasFaces', e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Contains faces</span>
                    </label>
                  </div>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  <button
                    onClick={() => setFilters({
                      dateFrom: '',
                      dateTo: '',
                      location: '',
                      fileType: 'all',
                      minSize: 0,
                      maxSize: 100,
                      hasLocation: false,
                      hasFaces: false
                    })}
                    className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          )}

            <TabPanel value={tabValue} index={0}>
                <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Describe what you're looking for
              </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Use natural language to find photos. For example: "sunset over mountains", "people at a party", "red car in the street"
              </p>
                <div className="flex gap-4">
                  <div className="flex-1 relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <SearchIcon />
                        </div>
                    <input
                    type="text"
                    placeholder="e.g., sunset over mountains, people at a party, red car..."
                    value={textQuery}
                    onChange={(e) => setTextQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                      className="w-full pl-10 pr-3 py-3 border border-gray-200/60 dark:border-gray-600/60 rounded-xl shadow-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm transition-all duration-200"
                    />
                </div>
                  <button
                  onClick={handleTextSearch}
                  disabled={!textQuery.trim() || isLoading}
                    className="min-w-[120px] px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transform hover:scale-105"
                    >
                    {isLoading ? (
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      'Search'
                    )}
                  </button>
              </div>
            </div>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
            <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Search by detected objects
              </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Select objects that should be present in the photos
              </p>
                <div className="space-y-4">
                  <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FilterIcon />
                  </div>
                    <select
                    multiple
                      className="w-full pl-10 pr-3 py-3 border border-gray-200/60 dark:border-gray-600/60 rounded-xl shadow-sm bg-white/80 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 backdrop-blur-sm transition-all duration-200"
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions, option => option.value);
                      setSelectedObjects(values);
                    }}
                  >
                      {commonObjects.map((obj) => (
                        <option key={obj} value={obj} className="py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                          {obj}
                        </option>
                      ))}
                    </select>
                </div>
                  
                  {selectedObjects.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedObjects.map((obj, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-700"
                        >
                          {obj}
                          <button
                            onClick={() => setSelectedObjects(prev => prev.filter((_, i) => i !== index))}
                            className="ml-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex gap-4">
                    <button
                      onClick={handleObjectSearch}
                      disabled={selectedObjects.length === 0 || isLoading}
                      className="min-w-[120px] px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transform hover:scale-105"
                    >
                      {isLoading ? (
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Search'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </TabPanel>
          </div>

          {/* Search Results */}
          {error && (
            <div className="mt-6 bg-red-100 dark:bg-red-900/50 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-300 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {results.length > 0 && (
            <div className="mt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Search Results ({results.length} photos found)
                </h3>
                <button
                  onClick={handleClearResults}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  <ClearIcon />
                  <span className="ml-2">Clear Results</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
                {results.map((photo: Photo) => (
                  <div key={photo.id} className="group bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-lg hover:shadow-2xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden hover:border-blue-300/50 dark:hover:border-blue-600/50 transition-all duration-300 backdrop-blur-sm hover:scale-105">
                    <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center relative overflow-hidden">
                      {/* Placeholder for actual image */}
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 opacity-50"></div>
                      <div className="relative z-10 text-center p-4">
                        <div className="w-12 h-12 mx-auto mb-2 text-gray-400 dark:text-gray-500">
                          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate">
                          {photo.filename}
                        </p>
                      </div>
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200"></div>
                    </div>
                    <div className="p-4">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate mb-1">
                        {photo.filename}
                      </p>
                      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 px-2 py-1 rounded-lg">
                        <span>{new Date(photo.created_at).toLocaleDateString()}</span>
                        {photo.file_size && (
                          <span>{(photo.file_size / 1024 / 1024).toFixed(1)} MB</span>
                        )}
                      </div>
                      {/* Tags/Objects if available */}
                      {photo.detected_objects && photo.detected_objects.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {photo.detected_objects.slice(0, 2).map((obj: string, idx: number) => (
                            <span key={idx} className="inline-block px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full">
                              {obj}
                            </span>
                          ))}
                          {photo.detected_objects.length > 2 && (
                            <span className="inline-block px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                              +{photo.detected_objects.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No Results */}
          {!isLoading && results.length === 0 && (textQuery || selectedObjects.length > 0 || hasActiveFilters()) && (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-8 p-6 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-3xl shadow-lg">
                <div className="w-full h-full text-gray-400 dark:text-gray-500">
                  <SearchIcon />
                </div>
              </div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent mb-4">
                No photos found
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-lg mx-auto text-lg leading-relaxed">
                Try adjusting your search terms, removing some filters, or upload more photos to expand your vault
              </p>
              {hasActiveFilters() && (
                <button
                  onClick={() => {
                    setFilters({
                      dateFrom: '',
                      dateTo: '',
                      location: '',
                      fileType: 'all',
                      minSize: 0,
                      maxSize: 100,
                      hasLocation: false,
                      hasFaces: false
                    });
                    setTextQuery('');
                    setSelectedObjects([]);
                  }}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ClearIcon />
                  <span className="ml-2">Clear all filters</span>
                </button>
              )}
            </div>
          )}

          {/* Getting Started */}
          {!isLoading && results.length === 0 && !textQuery && selectedObjects.length === 0 && !hasActiveFilters() && (
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-indigo-600/5 rounded-3xl blur-3xl"></div>
              <div className="relative bg-white/90 dark:bg-gray-800/90 rounded-3xl shadow-2xl p-10 max-w-4xl mx-auto backdrop-blur-lg border border-gray-200/50 dark:border-gray-700/50">
                <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-10 text-center">
                  How to Search Your Photos
                </h2>
                
                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                        <SearchIcon />
                      </div>
                      Natural Language
                    </h3>
                    <div className="space-y-4">
                      <div className="p-5 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-700 dark:to-gray-600 rounded-2xl border border-blue-200/50 dark:border-gray-600/50 shadow-sm hover:shadow-md transition-all duration-200">
                        <code className="text-base font-semibold text-blue-600 dark:text-blue-400">
                          "sunset over mountains"
                        </code>
                        <p className="text-base text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
                          Find photos with natural descriptions
                        </p>
                      </div>
                      <div className="p-5 bg-gradient-to-r from-green-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 rounded-2xl border border-green-200/50 dark:border-gray-600/50 shadow-sm hover:shadow-md transition-all duration-200">
                        <code className="text-base font-semibold text-green-600 dark:text-green-400">
                          "people at a party"
                        </code>
                        <p className="text-base text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
                          Search for scenes and activities
                        </p>
                      </div>
                      <div className="p-5 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-gray-700 dark:to-gray-600 rounded-2xl border border-purple-200/50 dark:border-gray-600/50 shadow-sm hover:shadow-md transition-all duration-200">
                        <code className="text-base font-semibold text-purple-600 dark:text-purple-400">
                          "red car in the street"
                        </code>
                        <p className="text-base text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
                          Describe objects and their context
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center">
                        <FilterIcon />
                      </div>
                      Advanced Features
                    </h3>
                    <ul className="space-y-4 text-base text-gray-600 dark:text-gray-400">
                      <li className="flex items-start p-3 bg-gray-50/50 dark:bg-gray-700/30 rounded-xl">
                        <span className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mt-2.5 mr-4 flex-shrink-0"></span>
                        <span className="leading-relaxed">Use natural language to describe what you're looking for</span>
                      </li>
                      <li className="flex items-start p-3 bg-gray-50/50 dark:bg-gray-700/30 rounded-xl">
                        <span className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mt-2.5 mr-4 flex-shrink-0"></span>
                        <span className="leading-relaxed">Search by specific objects detected in your photos</span>
                      </li>
                      <li className="flex items-start p-3 bg-gray-50/50 dark:bg-gray-700/30 rounded-xl">
                        <span className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mt-2.5 mr-4 flex-shrink-0"></span>
                        <span className="leading-relaxed">Use filters to narrow down results by date, location, or file type</span>
                      </li>
                      <li className="flex items-start p-3 bg-gray-50/50 dark:bg-gray-700/30 rounded-xl">
                        <span className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mt-2.5 mr-4 flex-shrink-0"></span>
                        <span className="leading-relaxed">Combine multiple search methods for more precise results</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


export default SearchPage;