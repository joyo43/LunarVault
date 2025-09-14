import React, { useEffect, useCallback } from 'react';
import AuthenticatedImage from '../common/AuthenticatedImage';

// Custom SVG Icons
const XMarkIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronLeftIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);

const ChevronRightIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
);

import type { Photo } from '../../store/slices/photosSlice';

interface FullscreenViewerProps {
  photo: Photo | null;
  photos: Photo[];
  isOpen: boolean;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

const FullscreenViewer: React.FC<FullscreenViewerProps> = ({
  photo,
  photos,
  isOpen,
  onClose,
  onNext,
  onPrevious,
}) => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isOpen) return;

      switch (event.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          onPrevious?.();
          break;
        case 'ArrowRight':
          onNext?.();
          break;
      }
    },
    [isOpen, onClose, onNext, onPrevious]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !photo) {
    return null;
  }

  const currentIndex = photos.findIndex(p => p.id === photo.id);
  const canGoNext = currentIndex < photos.length - 1;
  const canGoPrevious = currentIndex > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-95 flex items-center justify-center">
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 text-white hover:text-gray-300 transition-colors"
        aria-label="Close fullscreen view"
      >
        <XMarkIcon className="w-8 h-8" />
      </button>

      {/* Previous button */}
      {canGoPrevious && onPrevious && (
        <button
          onClick={onPrevious}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 p-2 text-white hover:text-gray-300 transition-colors"
          aria-label="Previous photo"
        >
          <ChevronLeftIcon className="w-8 h-8" />
        </button>
      )}

      {/* Next button */}
      {canGoNext && onNext && (
        <button
          onClick={onNext}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 p-2 text-white hover:text-gray-300 transition-colors"
          aria-label="Next photo"
        >
          <ChevronRightIcon className="w-8 h-8" />
        </button>
      )}

      {/* Photo info */}
      <div className="absolute top-4 left-4 z-10 text-white">
        <h2 className="text-lg font-medium">{photo.filename}</h2>
        <p className="text-sm text-gray-300">
          {currentIndex + 1} of {photos.length}
        </p>
      </div>

      {/* Main image */}
      <div className="w-full h-full flex items-center justify-center p-8">
        <AuthenticatedImage
          src={`http://localhost:3000/api/photos/${photo.id}`}
          alt={photo.filename}
          className="max-w-full max-h-full object-contain"
        />
      </div>

      {/* Background click to close */}
      <div
        className="absolute inset-0 -z-10"
        onClick={onClose}
        aria-label="Close fullscreen view"
      />
    </div>
  );
};

export default FullscreenViewer;