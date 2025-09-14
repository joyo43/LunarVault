import React, { useState } from 'react';
import { useAppDispatch } from '../../store/hooks';
import { toggleFavorite } from '../../store/slices/photosSlice';
import type { Photo } from '../../store/slices/photosSlice';
import { cn } from '../../lib/utils';
import AuthenticatedImage from '../common/AuthenticatedImage';

// Modern SVG Icons
const PlayIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const HeartIcon = ({ className = "w-5 h-5", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const TrashIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const DownloadIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const InfoIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const CheckIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </svg>
);

interface PhotoCardProps {
  photo: Photo;
  onPhotoClick: (photo: Photo) => void;
  onPhotoSelect: (photo: Photo, event: React.MouseEvent | React.ChangeEvent<HTMLInputElement>) => void;
  onPhotoDoubleClick: (photo: Photo) => void;
  onPhotoDelete?: (photo: Photo) => void;
  isSelected: boolean;
  width: number;
  height: number;
  style?: React.CSSProperties;
}

const PhotoCard: React.FC<PhotoCardProps> = ({ 
  photo, 
  onPhotoClick, 
  onPhotoSelect,
  onPhotoDoubleClick,
  onPhotoDelete,
  isSelected,
  width,
  height,
  style 
}) => {
  const dispatch = useAppDispatch();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleImageLoad = () => {
    setImageLoaded(true);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setImageLoaded(false);
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(toggleFavorite(photo.id));
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onPhotoDelete) {
      onPhotoDelete(photo);
    }
  };

  const handleSelectClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPhotoSelect(photo, e);
  };

  const isVideo = photo.mime_type?.startsWith('video/') || false;
  const formattedDate = new Date(photo.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div 
      style={style} 
      className="group relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-200/60 dark:border-gray-700/60',
          'transition-all duration-300 ease-out cursor-pointer',
          'hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/30',
          'hover:border-gray-300/80 dark:hover:border-gray-600/80',
          'hover:-translate-y-1 hover:scale-[1.02]',
          isSelected && 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-gray-900 shadow-lg'
        )}
        style={{ width: width - 8, height: height - 8 }}
        onClick={(e) => {
          if (e.detail === 2) {
            onPhotoDoubleClick(photo);
          } else {
            onPhotoClick(photo);
          }
        }}
      >
        {/* Main Image Container */}
        <div className="relative" style={{ height: height * 0.75 }}>
          {/* Loading State */}
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 animate-pulse flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-600 animate-pulse" />
            </div>
          )}

          {/* Error State */}
          {imageError && (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center flex-col">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-3">
                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Failed to load</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Try again</p>
            </div>
          )}

          {/* Main Image */}
          {!imageError && (
            <AuthenticatedImage
              src={`http://localhost:3000/api/photos/${photo.id}/thumbnail`}
              alt={photo.filename}
              className={cn(
                'w-full h-full object-cover transition-all duration-500',
                imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
                'group-hover:scale-110'
              )}
              onLoad={handleImageLoad}
              onError={handleImageError}
              loading="lazy"
            />
          )}

          {/* Gradient Overlay */}
          <div className={cn(
            'absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent',
            'transition-opacity duration-300',
            isHovered ? 'opacity-100' : 'opacity-0'
          )} />

          {/* Video Play Indicator */}
          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className={cn(
                'w-16 h-16 rounded-full bg-black/70 backdrop-blur-sm flex items-center justify-center',
                'transition-all duration-300 border-2 border-white/30',
                isHovered ? 'scale-110 bg-black/80' : 'scale-100'
              )}>
                <PlayIcon className="w-8 h-8 text-white ml-1" />
              </div>
            </div>
          )}

          {/* Selection Checkbox - Only visible when hovering or selected */}
          <div className={cn(
            'absolute top-3 left-3',
            'transition-all duration-300',
            isHovered || isSelected ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          )}>
            <button
              onClick={handleSelectClick}
              className={cn(
                'w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200',
                'backdrop-blur-sm shadow-lg',
                isSelected 
                  ? 'bg-blue-500 border-blue-500 text-white' 
                  : 'bg-white/90 dark:bg-gray-800/90 border-white/60 dark:border-gray-600/60 hover:border-blue-400 dark:hover:border-blue-400'
              )}
            >
              {isSelected && <CheckIcon className="w-3 h-3" />}
            </button>
          </div>

          {/* Favorite Indicator - Always visible if favorited, otherwise show on hover */}
          {(photo.is_favorite || isHovered) && (
            <div className={cn(
              'absolute top-3 right-3',
              'transition-all duration-300',
              photo.is_favorite ? 'opacity-100' : (isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2')
            )}>
              <button
                onClick={handleFavoriteClick}
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200',
                  'backdrop-blur-sm shadow-lg border',
                  photo.is_favorite
                    ? 'bg-red-500 border-red-400 text-white hover:bg-red-600'
                    : 'bg-white/90 dark:bg-gray-800/90 border-white/60 dark:border-gray-600/60 text-gray-600 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400'
                )}
                title={photo.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <HeartIcon className="w-4 h-4" filled={photo.is_favorite} />
              </button>
            </div>
          )}

          {/* Action Menu - Only visible on hover */}
          {isHovered && (
            <div className={cn(
              'absolute bottom-3 right-3 flex items-center space-x-2',
              'transition-all duration-300 opacity-100 translate-y-0'
            )}>
              {onPhotoDelete && (
                <button
                  onClick={handleDeleteClick}
                  className="w-8 h-8 rounded-full bg-red-500/90 backdrop-blur-sm border border-red-400/60 text-white flex items-center justify-center transition-all duration-200 hover:bg-red-600 hover:scale-110 shadow-lg"
                  title="Delete photo"
                >
                  <TrashIcon className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Handle info/details
                }}
                className="w-8 h-8 rounded-full bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border border-white/60 dark:border-gray-600/60 text-gray-700 dark:text-gray-300 flex items-center justify-center transition-all duration-200 hover:scale-110 hover:bg-white dark:hover:bg-gray-800 shadow-lg"
                title="Photo details"
              >
                <InfoIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Footer Info - Simplified */}
        <div className="p-4" style={{ height: height * 0.25 }}>
          <div className="flex flex-col justify-center h-full">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate mb-1">
              {photo.filename}
            </h3>
            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
              <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhotoCard;