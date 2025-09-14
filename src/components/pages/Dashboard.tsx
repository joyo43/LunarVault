import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchPhotos } from '../../store/slices/photosSlice';
import { fetchSystemStatus, getStatusColor } from '../../store/slices/systemSlice';
import AuthenticatedImage from '../common/AuthenticatedImage';

// Custom SVG Icons
const PhotoLibraryIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const CloudUploadIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

const SearchIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const DatabaseIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
  </svg>
);

const TrendingUpIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { photos, isLoading } = useAppSelector((state) => state.photos);
  const { status: systemStatus, isLoading: systemLoading } = useAppSelector((state) => state.system);
  const { user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchPhotos({ page: 1, limit: 6 }));
    dispatch(fetchSystemStatus());
    
    // Set up periodic system status updates every 30 seconds
    const interval = setInterval(() => {
      dispatch(fetchSystemStatus());
    }, 30000);
    
    return () => clearInterval(interval);
  }, [dispatch]);

  const stats = [
    {
      title: 'Total Photos',
      value: systemStatus?.search_index?.message?.includes('photos') 
        ? systemStatus.search_index.message.match(/\d+/)?.[0] || photos.length
        : photos.length,
      icon: <PhotoLibraryIcon />,
      colorClass: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: 'Recent Uploads',
      value: photos.filter(photo => {
        const uploadDate = new Date(photo.created_at);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return uploadDate > weekAgo;
      }).length,
      icon: <CloudUploadIcon />,
      colorClass: 'text-purple-600 dark:text-purple-400',
    },
    {
      title: 'Database Users',
      value: systemStatus?.database?.message?.includes('users') 
        ? systemStatus.database.message.match(/\d+/)?.[0] || 0
        : 0,
      icon: <DatabaseIcon />,
      colorClass: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      title: 'Storage Used',
      value: systemStatus?.storage?.used_space_gb 
        ? `${systemStatus.storage.used_space_gb.toFixed(2)} GB`
        : '0 GB',
      icon: <TrendingUpIcon />,
      colorClass: 'text-green-600 dark:text-green-400',
    },
  ];

  const quickActions = [
    {
      title: 'Upload Photos',
      description: 'Add new photos to your vault',
      action: () => navigate('/photos'),
      colorClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
    {
      title: 'Search Photos',
      description: 'Find photos using AI-powered search',
      action: () => navigate('/search'),
      colorClass: 'bg-purple-600 hover:bg-purple-700 text-white',
    },
    {
      title: 'View Gallery',
      description: 'Browse all your photos',
      action: () => navigate('/photos'),
      colorClass: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    },
  ];

  const recentPhotos = photos.slice(0, 6);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20 dark:from-slate-900 dark:via-blue-950/30 dark:to-purple-950/20">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-pink-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-600/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="relative container mx-auto px-4 py-6">
        {/* Modern Header with Gradient */}
        <div className="relative mb-8 p-8 rounded-2xl bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/30 shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-pink-600/10 rounded-2xl"></div>
          <div className="relative">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-3">
              Welcome back, {user?.username}!
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 font-medium">
              Here's what's happening in your photo vault
            </p>
          </div>
        </div>

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const gradients = [
              'from-blue-500 to-cyan-500',
              'from-purple-500 to-pink-500',
              'from-cyan-500 to-teal-500',
              'from-green-500 to-emerald-500'
            ];
            return (
              <div key={index} className="group relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl blur-xl" style={{background: `linear-gradient(135deg, ${stat.colorClass.includes('blue') ? '#3b82f6' : stat.colorClass.includes('purple') ? '#8b5cf6' : stat.colorClass.includes('cyan') ? '#06b6d4' : '#10b981'}, ${stat.colorClass.includes('blue') ? '#06b6d4' : stat.colorClass.includes('purple') ? '#ec4899' : stat.colorClass.includes('cyan') ? '#14b8a6' : '#059669'})`}}></div>
                <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/30 shadow-lg hover:shadow-2xl transition-all duration-300 group-hover:scale-105">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 text-sm mb-2 font-medium">
                        {stat.title}
                      </p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${gradients[index]} text-white shadow-lg`}>
                      {stat.icon}
                    </div>
                  </div>
                  <div className="mt-4 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${gradients[index]} rounded-full transition-all duration-1000 ease-out`} style={{width: '75%'}}></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Enhanced Quick Actions */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/30 shadow-xl">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
              Quick Actions
            </h2>
            <div className="space-y-4">
              {quickActions.map((action, index) => {
                const gradients = [
                  'from-blue-500 to-cyan-500',
                  'from-purple-500 to-pink-500',
                  'from-cyan-500 to-teal-500'
                ];
                return (
                  <div key={index} className="group relative overflow-hidden rounded-xl border border-gray-200/50 dark:border-gray-600/50 bg-gradient-to-r from-white/50 to-gray-50/50 dark:from-gray-800/50 dark:to-gray-700/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                    <div className="absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-10 transition-opacity duration-300" style={{background: `linear-gradient(135deg, ${index === 0 ? '#3b82f6' : index === 1 ? '#8b5cf6' : '#06b6d4'}, ${index === 0 ? '#06b6d4' : index === 1 ? '#ec4899' : '#14b8a6'})`}}></div>
                    <div className="relative p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                            {action.title}
                          </h3>
                          <p className="text-gray-600 dark:text-gray-300 text-sm">
                            {action.description}
                          </p>
                        </div>
                        <button
                          className={`px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r ${gradients[index]} shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200`}
                          onClick={action.action}
                        >
                          Go
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Enhanced Recent Photos */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/30 shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Recent Photos
              </h2>
              <button
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                onClick={() => navigate('/photos')}
              >
                View All
              </button>
            </div>
            {isLoading ? (
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{width: '60%'}}></div>
              </div>
            ) : recentPhotos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {recentPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-all duration-200 hover:scale-105 shadow-lg"
                    onClick={() => navigate('/photos')}
                  >
                    <AuthenticatedImage
                      src={`http://localhost:3000/api/photos/${photo.id}/thumbnail`}
                      alt={photo.filename}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 dark:text-gray-500 mb-4 flex justify-center">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-4">
                  No photos yet. Start by uploading some!
                </p>
                <button
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                  onClick={() => navigate('/photos')}
                >
                  Upload Photos
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced System Status */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 mt-6 border border-white/20 dark:border-gray-700/30 shadow-xl">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-6">
            System Status
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {systemLoading ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex flex-col space-y-2 p-4 bg-gray-100 dark:bg-gray-700 rounded-xl animate-pulse">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                    <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24"></div>
                  </div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-32"></div>
                </div>
              ))
            ) : systemStatus ? (
              // Real system status
              [
                { key: 'photo_processing', label: 'Photo Processing', data: systemStatus.photo_processing },
                { key: 'object_detection', label: 'Object Detection', data: systemStatus.object_detection },
                { key: 'search_index', label: 'Search Index', data: systemStatus.search_index },
                { key: 'database', label: 'Database', data: systemStatus.database },
                { key: 'storage', label: 'Storage', data: systemStatus.storage },
              ].map(({ key, label, data }) => {
                const statusColor = getStatusColor(data.status);
                const colorClasses = {
                  green: 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200/50 dark:border-green-700/50 text-green-800 dark:text-green-300 bg-green-500',
                  blue: 'from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border-blue-200/50 dark:border-blue-700/50 text-blue-800 dark:text-blue-300 bg-blue-500',
                  yellow: 'from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 border-yellow-200/50 dark:border-yellow-700/50 text-yellow-800 dark:text-yellow-300 bg-yellow-500',
                  red: 'from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 border-red-200/50 dark:border-red-700/50 text-red-800 dark:text-red-300 bg-red-500',
                  gray: 'from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20 border-gray-200/50 dark:border-gray-700/50 text-gray-800 dark:text-gray-300 bg-gray-500',
                }[statusColor] || colorClasses.gray;
                
                const [bgClasses, dotClass] = colorClasses.split(' bg-');
                
                return (
                  <div key={key} className={`flex flex-col space-y-2 p-4 bg-gradient-to-r ${bgClasses} rounded-xl border hover:shadow-lg transition-all duration-200`}>
                    <div className="flex items-center space-x-2">
                      <div className={`w-3 h-3 bg-${dotClass} rounded-full ${data.status === 'error' ? '' : 'animate-pulse'}`}></div>
                      <span className={`font-semibold text-sm ${bgClasses.split(' ').find(c => c.startsWith('text-'))}`}>
                        {label}
                      </span>
                    </div>
                    <div className="text-xs opacity-75">
                      <div className="font-medium mb-1">
                        Status: {data.status.charAt(0).toUpperCase() + data.status.slice(1)}
                      </div>
                      <div className="text-xs leading-relaxed">
                        {data.message}
                      </div>
                      {key === 'storage' && data.available_space_gb && (
                        <div className="mt-2 space-y-1">
                          <div>Available: {data.available_space_gb.toFixed(1)} GB</div>
                          <div>Used: {data.used_space_gb.toFixed(3)} GB</div>
                          <div className="w-full bg-white/30 rounded-full h-1.5 mt-1">
                            <div 
                              className="bg-white rounded-full h-1.5 transition-all duration-300" 
                              style={{width: `${Math.min((data.used_space_gb / (data.used_space_gb + data.available_space_gb)) * 100, 100)}%`}}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              // Fallback static status
              [
                { label: 'Photo Processing', status: 'Unknown', color: 'gray' },
                { label: 'Object Detection', status: 'Unknown', color: 'gray' },
                { label: 'Search Index', status: 'Unknown', color: 'gray' },
                { label: 'Database', status: 'Unknown', color: 'gray' },
                { label: 'Storage', status: 'Unknown', color: 'gray' },
              ].map(({ label, status, color }, index) => (
                <div key={index} className="flex items-center space-x-3 p-4 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20 rounded-xl border border-gray-200/50 dark:border-gray-700/50">
                  <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                  <span className="text-gray-800 dark:text-gray-300 font-medium text-sm">
                    {label}: {status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;