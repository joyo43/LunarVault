import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import PhotoCard from './PhotoCard';
import { Photo } from '../../store/slices/photosSlice';

// Custom styles for scrollbar hiding
const scrollbarHideStyle = {
  scrollbarWidth: 'none' as const,
  msOverflowStyle: 'none' as const,
  '&::-webkit-scrollbar': {
    display: 'none'
  }
};
// Custom SVG Icons
const ChevronDownIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const ChevronUpIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
  </svg>
);

const PlayIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

interface TimelineGroup {
  date: string;
  photos: Photo[];
  videos: Photo[];
  isExpanded: boolean;
}

interface TimelineViewProps {
  photos?: Photo[];
  onPhotoClick?: (photo: Photo) => void;
  onPhotoSelect?: (photo: Photo, selected: boolean) => void;
  onPhotoDelete?: (photo: Photo) => void;
  selectedPhotos?: Set<string>;
}

const TimelineView: React.FC<TimelineViewProps> = ({
  photos: propPhotos,
  onPhotoClick,
  onPhotoSelect,
  onPhotoDelete,
  selectedPhotos = new Set()
}) => {
  const storePhotos = useSelector((state: RootState) => state.photos.photos);
  const isLoading = useSelector((state: RootState) => state.photos.isLoading);
  const photos = propPhotos || storePhotos;
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  if (isLoading) {
    return (
      <div className="space-y-8 p-6">
        {/* Date Header Skeleton */}
        <div className="animate-pulse">
          <div className="h-8 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded-xl w-48 mb-6"></div>
        </div>
        
        {/* Photo Grid Skeleton */}
        <div className="space-y-3">
          {[...Array(3)].map((_, rowIndex) => (
            <div key={rowIndex} className="flex gap-3">
              {[...Array(4)].map((_, colIndex) => (
                <div
                  key={colIndex}
                  className="animate-pulse bg-gradient-to-br from-gray-200 via-gray-300 to-gray-200 rounded-2xl"
                  style={{
                    width: `${200 + (colIndex * 50)}px`,
                    height: '220px',
                    animationDelay: `${(rowIndex * 4 + colIndex) * 100}ms`
                  }}
                >
                  <div className="w-full h-full bg-gradient-to-t from-gray-300/50 to-transparent rounded-2xl"></div>
                </div>
              ))}
            </div>
          ))}
        </div>
        
        {/* Loading Status */}
        <div className="flex items-center justify-center py-8">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-gray-600 font-medium">Loading your memories...</span>
          </div>
        </div>
      </div>
    );
  }

  // Group photos by date
  const timelineGroups = useMemo(() => {
    const groups: { [key: string]: TimelineGroup } = {};
    
    photos.forEach(photo => {
      const date = new Date(photo.created_at).toDateString();
      
      if (!groups[date]) {
        groups[date] = {
          date,
          photos: [],
          videos: [],
          isExpanded: expandedGroups.has(date)
        };
      }
      
      // Check if it's a video based on file extension
      const isVideo = /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(photo.filename);
      
      if (isVideo) {
        groups[date].videos.push(photo);
      } else {
        groups[date].photos.push(photo);
      }
    });
    
    // Sort groups by date (newest first)
    return Object.values(groups).sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [photos, expandedGroups]);

  const toggleGroup = (date: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
  };

  const renderJustifiedRow = (items: Photo[], startIndex: number, targetHeight: number = 220) => {
    if (items.length === 0) return null;
    
    // Calculate aspect ratios and total width with improved responsive handling
    let totalAspectRatio = 0;
    items.forEach(item => {
      const aspectRatio = item.width && item.height ? item.width / item.height : 1.5;
      totalAspectRatio += aspectRatio;
    });
    
    const containerWidth = containerRef.current?.clientWidth || 1200;
    const gap = 12; // Increased gap for modern spacing
    const availableWidth = containerWidth - (gap * (items.length - 1));
    const rowHeight = Math.min(targetHeight, Math.max(180, availableWidth / totalAspectRatio)); // Minimum height for mobile
    
    return (
      <div className="flex gap-3 mb-3" style={{ height: `${rowHeight}px` }}>
        {items.map((item, index) => {
          const aspectRatio = item.width && item.height ? item.width / item.height : 1.5;
          const width = rowHeight * aspectRatio;
          const isVideo = /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(item.filename);
          
          return (
            <div
              key={`${startIndex}-${index}`}
              className="group relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-black/10 hover:z-10"
              style={{ width: `${width}px`, height: `${rowHeight}px` }}
              onClick={() => onPhotoClick?.(item)}
            >
              <PhotoCard
                photo={item}
                isSelected={selectedPhotos.has(item.id)}
                onPhotoSelect={(photo, event) => {
                  event.preventDefault();
                  onPhotoSelect?.(item, !selectedPhotos.has(item.id));
                }}
                onPhotoClick={() => onPhotoClick?.(item)}
                onPhotoDoubleClick={() => onPhotoClick?.(item)}
                onPhotoDelete={onPhotoDelete}
                width={width}
                height={rowHeight}
                style={{ width: '100%', height: '100%' }}
              />
              {/* Modern Video Overlay */}
              {isVideo && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-white/30 group-hover:scale-110 transition-all duration-300">
                      <PlayIcon className="w-8 h-8 text-white ml-1" />
                    </div>
                  </div>
                  {/* Video Badge */}
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-black/50 text-white backdrop-blur-sm">
                      <PlayIcon className="w-3 h-3 mr-1" />
                      Video
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderPhotoGrid = (photos: Photo[], isExpanded: boolean) => {
    if (photos.length === 0) return null;
    
    if (!isExpanded) {
      // Show only first few photos in collapsed state
      const previewPhotos = photos.slice(0, 6);
      return (
        <div className="grid grid-cols-6 gap-2">
          {previewPhotos.map((photo, index) => {
            const isVideo = /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(photo.filename);
            return (
              <div
                key={index}
                className="relative aspect-square overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => onPhotoClick?.(photo)}
              >
                <PhotoCard
                  photo={photo}
                  isSelected={selectedPhotos.has(photo.id)}
                  onPhotoSelect={(photo, event) => {
                    event.preventDefault();
                    onPhotoSelect?.(photo, !selectedPhotos.has(photo.id));
                  }}
                  onPhotoClick={() => onPhotoClick?.(photo)}
                  onPhotoDoubleClick={() => onPhotoClick?.(photo)}
                  onPhotoDelete={onPhotoDelete}
                  width={150}
                  height={150}
                  style={{ width: '100%', height: '100%' }}
                />
                {isVideo && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                    <PlayIcon className="w-8 h-8 text-white opacity-80" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }
    
    // Justified layout for expanded state
    const rows: Photo[][] = [];
    let currentRow: Photo[] = [];
    let currentRowWidth = 0;
    const targetRowWidth = containerRef.current?.clientWidth || 1200;
    const targetHeight = 200;
    
    photos.forEach(photo => {
      const aspectRatio = photo.width && photo.height ? photo.width / photo.height : 1;
      const photoWidth = targetHeight * aspectRatio;
      
      if (currentRowWidth + photoWidth > targetRowWidth && currentRow.length > 0) {
        rows.push([...currentRow]);
        currentRow = [photo];
        currentRowWidth = photoWidth;
      } else {
        currentRow.push(photo);
        currentRowWidth += photoWidth;
      }
    });
    
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }
    
    return (
      <div className="space-y-2">
        {rows.map((row, rowIndex) => renderJustifiedRow(row, rowIndex))}
      </div>
    );
  };

  const renderVideoHighlights = (videos: Photo[]) => {
    if (videos.length === 0) return null;
    
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent flex items-center">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mr-3">
              <PlayIcon className="w-4 h-4 text-white" />
            </div>
            Video Highlights
          </h4>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
            {videos.length} video{videos.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        {/* Modern Video Carousel */}
        <div className="relative">
          <div className="flex gap-4 overflow-x-auto pb-4" style={scrollbarHideStyle}>
            {videos.slice(0, 8).map((video, index) => (
              <div
                key={index}
                className="group relative flex-shrink-0 w-40 h-28 overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-purple-500/25"
                onClick={() => onPhotoClick?.(video)}
              >
                <PhotoCard
                  photo={video}
                  isSelected={selectedPhotos.has(video.id)}
                  onPhotoSelect={(photo, event) => {
                    event.preventDefault();
                    onPhotoSelect?.(video, !selectedPhotos.has(video.id));
                  }}
                  onPhotoClick={() => onPhotoClick?.(video)}
                  onPhotoDoubleClick={() => onPhotoClick?.(video)}
                  onPhotoDelete={onPhotoDelete}
                  width={160}
                  height={112}
                  style={{ width: '100%', height: '100%' }}
                />
                {/* Modern Video Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-white/30 transition-all duration-300">
                      <PlayIcon className="w-6 h-6 text-white ml-0.5" />
                    </div>
                  </div>
                  {/* Video Duration Badge */}
                  <div className="absolute bottom-2 right-2">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-black/50 text-white backdrop-blur-sm">
                      <PlayIcon className="w-3 h-3 mr-1" />
                      Video
                    </span>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Show More Videos Card */}
            {videos.length > 8 && (
              <div className="flex-shrink-0 w-40 h-28 bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 rounded-2xl flex flex-col items-center justify-center text-purple-600 dark:text-purple-400 cursor-pointer hover:from-purple-200 hover:to-pink-200 dark:hover:from-purple-900/50 dark:hover:to-pink-900/50 transition-all duration-300">
                <PlayIcon className="w-6 h-6 mb-1" />
                <span className="text-sm font-medium">+{videos.length - 8}</span>
                <span className="text-xs opacity-75">more videos</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (timelineGroups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <div className="text-center max-w-md">
          {/* Modern Empty State Icon */}
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-blue-500/25">
            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          
          {/* Modern Typography */}
          <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-4">
            Your Timeline Awaits
          </h3>
          
          <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
            Start building your visual story by uploading your first photos and videos. Your memories will be organized beautifully here.
          </p>
          
          {/* Call to Action */}
          <div className="space-y-4">
            <button className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-2xl hover:from-blue-600 hover:to-purple-700 hover:shadow-xl hover:shadow-blue-500/25 transition-all duration-300 transform hover:scale-105">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Upload Photos
            </button>
            
            <div className="flex items-center justify-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                Auto-organized
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                Smart timeline
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                Video highlights
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-12 p-4">
      {timelineGroups.map((group) => {
        const isExpanded = expandedGroups.has(group.date);
        const totalItems = group.photos.length + group.videos.length;
        
        return (
          <div key={group.date} className="relative">
            {/* Modern Timeline Card Container */}
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-3xl shadow-xl shadow-blue-500/5 overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/10 hover:border-blue-200/50 dark:hover:border-blue-700/50">
            {/* Modern Sticky Date Header */}
            <div className="sticky top-0 z-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl py-4 border-b border-gray-200/50 dark:border-gray-700/50">
              <button
                onClick={() => toggleGroup(group.date)}
                className="group flex items-center justify-between w-full text-left hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-purple-50/50 dark:hover:from-blue-900/20 dark:hover:to-purple-900/20 rounded-2xl p-4 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/10"
              >
                <div className="space-y-1">
                  <h3 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                    {formatDate(group.date)}
                  </h3>
                  <div className="flex items-center space-x-3 text-sm">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                      {totalItems} item{totalItems !== 1 ? 's' : ''}
                    </span>
                    {group.videos.length > 0 && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                        {group.videos.length} video{group.videos.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full transition-all duration-300 ${isExpanded ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                  {isExpanded ? (
                    <ChevronUpIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors duration-300" />
                  ) : (
                    <ChevronDownIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors duration-300" />
                  )}
                </div>
              </button>
            </div>
              
              {/* Content Container with Smooth Animations */}
              <div className="overflow-hidden">
                <div className={`transition-all duration-700 ease-in-out ${isExpanded ? 'max-h-none opacity-100' : 'max-h-96 opacity-95'}`}>
                  <div className="p-6 space-y-6">
                    {/* Video Highlights with Slide Animation */}
                    <div className={`transition-all duration-500 ease-out transform ${isExpanded && group.videos.length > 0 ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-4 opacity-0 scale-95 pointer-events-none'}`}>
                      {isExpanded && renderVideoHighlights(group.videos)}
                    </div>
                    
                    {/* Photo Grid with Staggered Animation */}
                    <div className={`transition-all duration-600 ease-out transform ${isExpanded ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-2 opacity-90 scale-98'}`}>
                      {renderPhotoGrid(group.photos, isExpanded)}
                    </div>
                  </div>
                </div>
                
                {/* Show More Button */}
                {!isExpanded && totalItems > 6 && (
                  <div className="text-center pt-4 border-t border-gray-200/50 dark:border-gray-700/50">
                    <button
                      onClick={() => toggleGroup(group.date)}
                      className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm font-medium rounded-full hover:from-blue-600 hover:to-purple-700 hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300 transform hover:scale-105"
                    >
                      <span>Show {totalItems - 6} more items</span>
                      <ChevronDownIcon className="w-4 h-4 ml-2" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TimelineView;