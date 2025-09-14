import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Grid } from 'react-window';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { togglePhotoSelection, clearSelection, selectAllPhotos, fetchPhotos } from '../../store/slices/photosSlice';
import PhotoCard from './PhotoCard';
import FullscreenViewer from './FullscreenViewer';
import { cn } from '../../lib/utils';
import type { Photo } from '../../store/slices/photosSlice';

interface GridItemData {
  photos: Photo[];
  columnsPerRow: number;
  selectedPhotos: string[];
  onPhotoClick: (photo: Photo) => void;
  onPhotoSelect: (photo: Photo, event: React.MouseEvent | React.ChangeEvent<HTMLInputElement>) => void;
  onPhotoDoubleClick: (photo: Photo) => void;
  onPhotoDelete?: (photo: Photo) => void;
}

interface GridItemProps {
  ariaAttributes: {
    "aria-colindex": number;
    role: "gridcell";
  };
  columnIndex: number;
  rowIndex: number;
  style: React.CSSProperties;
}

const GridItem = ({ 
  columnIndex, 
  rowIndex, 
  style,
  data,
}: GridItemProps & { data: GridItemData }) => {
  const {
    photos,
    columnsPerRow,
    selectedPhotos,
    onPhotoClick,
    onPhotoSelect,
    onPhotoDoubleClick,
    onPhotoDelete,
  } = data;
  const index = rowIndex * columnsPerRow + columnIndex;
  const photo = photos[index];

  if (!photo) {
    return <div style={style} />;
  }

  const isSelected = selectedPhotos.includes(photo.id.toString());
  const itemSize = 200; // Base item size

  return (
    <div style={style}>
      <PhotoCard
        photo={photo}
        onPhotoClick={onPhotoClick}
        onPhotoSelect={onPhotoSelect}
        onPhotoDoubleClick={onPhotoDoubleClick}
        onPhotoDelete={onPhotoDelete}
        isSelected={isSelected}
        width={itemSize}
        height={itemSize + 80}
      />
    </div>
  );
};

interface PhotoGridProps {
  photos?: Photo[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  className?: string;
  onPhotoClick?: (photo: Photo) => void;
  onPhotoSelect?: (photo: Photo, selected: boolean) => void;
  onPhotoDelete?: (photo: Photo) => void;
  selectedPhotos?: Set<string>;
}

const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos: propPhotos,
  loading = false,
  onLoadMore,
  hasMore = false,
  className,
  onPhotoClick,
  onPhotoSelect,
  onPhotoDelete,
  selectedPhotos: propSelectedPhotos,
}) => {
  const dispatch = useAppDispatch();
  const { photos: storePhotos, isLoading, hasMore: storeHasMore, selectedPhotos: storeSelectedPhotos } = useAppSelector((state) => state.photos);
  
  // Use external selection state if provided, otherwise use store state
  const selectedPhotos = propSelectedPhotos ? Array.from(propSelectedPhotos) : storeSelectedPhotos;
  
  // Use prop photos if provided, otherwise use store photos
  const photos = propPhotos || storePhotos;
  const isLoadingState = loading || isLoading;
  const hasMoreState = hasMore || storeHasMore;
  
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [gridRef, setGridRef] = useState<HTMLDivElement | null>(null);
  const [fullscreenPhoto, setFullscreenPhoto] = useState<Photo | null>(null);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  
  // Calculate grid dimensions
  const { columnsPerRow, itemSize, rowCount } = useMemo(() => {
    if (containerSize.width === 0) {
      return { columnsPerRow: 1, itemSize: 200, rowCount: 0 };
    }

    // Responsive breakpoints with optimal item sizes
    const getResponsiveConfig = (width: number) => {
      if (width < 640) { // Mobile
        return { minSize: 150, maxSize: 200, idealColumns: 2, gap: 8 };
      } else if (width < 768) { // Small tablet
        return { minSize: 180, maxSize: 240, idealColumns: 3, gap: 12 };
      } else if (width < 1024) { // Tablet
        return { minSize: 200, maxSize: 280, idealColumns: 4, gap: 16 };
      } else if (width < 1280) { // Small desktop
        return { minSize: 220, maxSize: 300, idealColumns: 5, gap: 16 };
      } else if (width < 1536) { // Desktop
        return { minSize: 240, maxSize: 320, idealColumns: 6, gap: 20 };
      } else { // Large desktop
        return { minSize: 260, maxSize: 350, idealColumns: 7, gap: 24 };
      }
    };

    const config = getResponsiveConfig(containerSize.width);
    const availableWidth = containerSize.width - 32; // Account for padding and scrollbar
    
    // Calculate optimal columns based on available width and preferred item size
    let columns = Math.floor(availableWidth / (config.minSize + config.gap));
    columns = Math.max(1, Math.min(columns, config.idealColumns));
    
    // Calculate item size with proper spacing
    const totalGapWidth = config.gap * (columns - 1);
    let calculatedItemSize = (availableWidth - totalGapWidth) / columns;
    
    // Ensure item size stays within bounds
    calculatedItemSize = Math.max(config.minSize, Math.min(calculatedItemSize, config.maxSize));
    
    const rows = Math.ceil(photos.length / columns);
    
    return {
      columnsPerRow: columns,
      itemSize: calculatedItemSize,
      rowCount: rows,
    };
  }, [containerSize.width, photos.length]);
  
  // Handle container resize
  useEffect(() => {
    if (!gridRef) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setContainerSize({ width, height });
      }
    });

    resizeObserver.observe(gridRef);
    return () => resizeObserver.disconnect();
  }, [gridRef]);
  
  // Handle photo click
  const handlePhotoClick = useCallback((photo: Photo) => {
    if (onPhotoClick) {
      onPhotoClick(photo);
    }
  }, [onPhotoClick]);

  // Handle photo selection
  const handlePhotoSelect = useCallback((photo: Photo, event: React.MouseEvent | React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation();
    
    if (onPhotoSelect && propSelectedPhotos) {
      // Use external selection handler
      const isCurrentlySelected = propSelectedPhotos.has(photo.id);
      onPhotoSelect(photo, !isCurrentlySelected);
    } else {
      // Use Redux store selection
      dispatch(togglePhotoSelection(photo.id.toString()));
    }
  }, [dispatch, onPhotoSelect, propSelectedPhotos]);

  // Handle photo double click (fullscreen)
  const handlePhotoDoubleClick = useCallback((photo: Photo) => {
    setFullscreenPhoto(photo);
    setIsFullscreenOpen(true);
  }, []);
  
  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target !== document.body) return;
      if (isFullscreenOpen) return; // Let fullscreen viewer handle keys

      switch (e.key) {
        case 'Escape':
          dispatch(clearSelection());
          break;
        case 'a':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            dispatch(selectAllPhotos());
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, isFullscreenOpen]);
  
  // Load initial photos if using store
  useEffect(() => {
    if (!propPhotos && photos.length === 0 && !isLoadingState) {
      dispatch(fetchPhotos({ page: 1, limit: 20 }));
    }
  }, [dispatch, propPhotos, photos.length, isLoadingState]);

  if (photos.length === 0 && !isLoadingState) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <div className="text-lg font-medium">No photos found</div>
          <div className="text-sm">Upload some photos to get started</div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('h-full w-full', className)}>
      <div 
        ref={setGridRef} 
        className="h-full w-full p-4 sm:p-6 lg:p-8"
        style={{
          paddingLeft: containerSize.width < 640 ? '8px' : containerSize.width < 1024 ? '16px' : '24px',
          paddingRight: containerSize.width < 640 ? '8px' : containerSize.width < 1024 ? '16px' : '24px',
        }}
      >
        {containerSize.width > 0 && (
          <Grid
            columnCount={columnsPerRow}
            columnWidth={itemSize}
            rowCount={rowCount}
            rowHeight={itemSize + 80}
            overscanCount={3}
            style={{
              height: containerSize.height - (containerSize.width < 640 ? 16 : containerSize.width < 1024 ? 32 : 48),
              width: containerSize.width - (containerSize.width < 640 ? 16 : containerSize.width < 1024 ? 32 : 48),
            }}
            cellComponent={GridItem}
            cellProps={{
              data: {
                photos,
                columnsPerRow,
                selectedPhotos,
                onPhotoClick: handlePhotoClick,
                onPhotoSelect: handlePhotoSelect,
                onPhotoDoubleClick: handlePhotoDoubleClick,
                onPhotoDelete,
              }
            }}
          />
        )}
      </div>

      {/* Loading indicator */}
      {isLoadingState && (
        <div className="flex items-center justify-center py-8">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      )}

      {/* Load more trigger */}
      {hasMoreState && onLoadMore && (
        <div className="flex items-center justify-center py-4">
          <button
            onClick={onLoadMore}
            className="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          >
            Load More
          </button>
        </div>
      )}
      
      <FullscreenViewer
        photo={fullscreenPhoto}
        photos={photos}
        isOpen={isFullscreenOpen}
        onClose={() => {
          setIsFullscreenOpen(false);
          setFullscreenPhoto(null);
        }}
        onNext={() => {
          if (fullscreenPhoto) {
            const currentIndex = photos.findIndex(p => p.id === fullscreenPhoto.id);
            if (currentIndex < photos.length - 1) {
              setFullscreenPhoto(photos[currentIndex + 1]);
            }
          }
        }}
        onPrevious={() => {
          if (fullscreenPhoto) {
            const currentIndex = photos.findIndex(p => p.id === fullscreenPhoto.id);
            if (currentIndex > 0) {
              setFullscreenPhoto(photos[currentIndex - 1]);
            }
          }
        }}
      />
    </div>
  );
};

export default PhotoGrid;