import React, { useEffect, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchPhotos, uploadPhoto, deletePhoto } from '../../store/slices/photosSlice';
import PhotoGrid from '../photos/PhotoGrid';
import TimelineView from '../photos/TimelineView';
import ConfirmationModal from '../common/ConfirmationModal';
import { cn } from '../../lib/utils';
// Custom SVG Icons
const PlusIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const CloudArrowUpIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
  </svg>
);

const ArrowDownTrayIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const XMarkIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const MagnifyingGlassIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
  </svg>
);

const Squares2X2Icon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
  </svg>
);

const ClockIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);



type ViewMode = 'grid' | 'timeline';

const PhotosPage: React.FC = () => {
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  const [photoDetailOpen, setPhotoDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedPhotos, setSelectedPhotos] = useState<Set<string>>(new Set());
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const dispatch = useAppDispatch();
  const { photos, isLoading, error } = useAppSelector((state) => state.photos);



  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => {
      dispatch(uploadPhoto(file));
    });
    setUploadDialogOpen(false);
  }, [dispatch]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.bmp', '.webp']
    },
    multiple: true,
  });

  useEffect(() => {
    dispatch(fetchPhotos({ page: 1, limit: 50 }));
  }, [dispatch]);

  const handlePhotoClick = (photo: any) => {
    setSelectedPhoto(photo);
    setPhotoDetailOpen(true);
  };

  const handlePhotoSelect = (photo: any, selected: boolean) => {
    setSelectedPhotos(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(photo.id);
      } else {
        newSet.delete(photo.id);
      }
      return newSet;
    });
  };

  const handlePhotoDelete = useCallback((photo: any) => {
    setPhotoToDelete(photo);
    setDeleteConfirmOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (photoToDelete) {
      setIsDeleting(true);
      try {
        await dispatch(deletePhoto(photoToDelete.id)).unwrap();
        setDeleteConfirmOpen(false);
        setPhotoToDelete(null);
      } catch (error) {
        console.error('Failed to delete photo:', error);
      } finally {
        setIsDeleting(false);
      }
    }
  }, [dispatch, photoToDelete]);

  const cancelDelete = useCallback(() => {
    setDeleteConfirmOpen(false);
    setPhotoToDelete(null);
    setIsDeleting(false);
  }, []);

  // Filter photos based on search query
  const filteredPhotos = photos.filter(photo => {
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    const filename = photo.filename?.toLowerCase() || '';
    const detectedObjects = photo.detected_objects?.join(' ').toLowerCase() || '';
    
    return filename.includes(query) || detectedObjects.includes(query);
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-indigo-900">
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-pink-600/10 rounded-3xl blur-3xl"></div>
          <div className="relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20 dark:border-slate-700/50">
            <div className="flex flex-col space-y-6">
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
                  Photos
                </h1>
                <p className="text-slate-600 dark:text-slate-300 text-lg">
                  Your personal photo vault
                </p>
              </div>
              
              {/* Search Bar and View Toggle */}
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="relative max-w-md flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MagnifyingGlassIcon className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search photos by filename, objects, or tags..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-slate-200 dark:border-slate-600 rounded-xl bg-white/70 dark:bg-slate-700/70 backdrop-blur-sm text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                </div>
                
                {/* View Toggle */}
                <div className="flex bg-white/50 dark:bg-slate-700/50 backdrop-blur-sm rounded-xl p-1 border border-slate-200 dark:border-slate-600">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      "flex items-center px-4 py-2 rounded-lg transition-all duration-200 font-medium text-sm",
                      viewMode === 'grid'
                        ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-600/50"
                    )}
                  >
                    <Squares2X2Icon className="w-4 h-4 mr-2" />
                    Grid
                  </button>
                  <button
                    onClick={() => setViewMode('timeline')}
                    className={cn(
                      "flex items-center px-4 py-2 rounded-lg transition-all duration-200 font-medium text-sm",
                      viewMode === 'timeline'
                        ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-600/50"
                    )}
                  >
                    <ClockIcon className="w-4 h-4 mr-2" />
                    Timeline
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Empty State */}
        {photos.length === 0 && !isLoading ? (
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-pink-600/5 rounded-3xl blur-3xl"></div>
            <div className="relative bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-16 text-center shadow-xl border border-white/20 dark:border-slate-700/50">
              <div className="relative inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-3xl mb-6 shadow-lg">
                <CloudArrowUpIcon className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-3xl animate-pulse"></div>
              </div>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-3">No photos yet</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-8 text-lg max-w-md mx-auto">
                Start building your photo vault by uploading some images
              </p>
              <button
                onClick={() => setUploadDialogOpen(true)}
                className="group relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-2xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                <CloudArrowUpIcon className="relative w-6 h-6 mr-3" />
                <span className="relative font-semibold text-lg">Upload Your First Photos</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="h-[calc(100vh-200px)] min-h-[400px]">
            {filteredPhotos.length === 0 && searchQuery.trim() ? (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-pink-600/5 rounded-3xl blur-3xl"></div>
                <div className="relative bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-3xl p-16 text-center shadow-xl border border-white/20 dark:border-slate-700/50">
                  <div className="relative inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-3xl mb-6 shadow-lg">
                    <MagnifyingGlassIcon className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-3xl animate-pulse"></div>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-3">No photos found</h3>
                  <p className="text-slate-600 dark:text-slate-400 mb-8 text-lg max-w-md mx-auto">
                    No photos match your search for "{searchQuery}". Try different keywords or check your spelling.
                  </p>
                  <button
                    onClick={() => setSearchQuery('')}
                    className="group relative inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-2xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                    <span className="relative font-semibold text-lg">Clear Search</span>
                  </button>
                </div>
              </div>
            ) : (
              viewMode === 'grid' ? (
                <PhotoGrid 
                  photos={filteredPhotos} 
                  onPhotoClick={handlePhotoClick}
                  onPhotoSelect={handlePhotoSelect}
                  onPhotoDelete={handlePhotoDelete}
                  selectedPhotos={selectedPhotos}
                />
              ) : (
                <TimelineView 
                  photos={filteredPhotos} 
                  onPhotoClick={handlePhotoClick}
                  onPhotoSelect={handlePhotoSelect}
                  onPhotoDelete={handlePhotoDelete}
                  selectedPhotos={selectedPhotos}
                />
              )
            )}
          </div>
        )}

        {/* Upload FAB */}
        <button
          onClick={() => setUploadDialogOpen(true)}
          className="group fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl shadow-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 flex items-center justify-center transform hover:scale-110 hover:rotate-3"
          aria-label="upload"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-2xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
          <PlusIcon className="relative w-7 h-7" />
        </button>

        {/* Upload Dialog */}
        {uploadDialogOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="relative bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl p-8 w-full max-w-lg mx-4 shadow-2xl border border-white/20 dark:border-slate-700/50">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-purple-600/5 to-pink-600/5 rounded-3xl"></div>
              <div className="relative flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Upload Photos</h2>
                <button
                  onClick={() => setUploadDialogOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
              
              <div
                {...getRootProps()}
                className={cn(
                  "relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300",
                  isDragActive
                    ? "border-blue-500 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 scale-105"
                    : "border-slate-300 dark:border-slate-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-gradient-to-br hover:from-blue-50/50 hover:to-purple-50/50 dark:hover:from-blue-900/10 dark:hover:to-purple-900/10"
                )}
              >
                <input {...getInputProps()} />
                <div className="relative inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-2xl mb-6 shadow-lg">
                  <CloudArrowUpIcon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  {isDragActive && <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-2xl animate-pulse"></div>}
                </div>
                <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-200 mb-3">
                  {isDragActive ? 'Drop the files here' : 'Drag & drop photos here'}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mb-3 text-lg">or click to select files</p>
                <p className="text-sm text-slate-500 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-4 py-2 rounded-xl inline-block">
                  Supports: JPEG, PNG, GIF, BMP, WebP
                </p>
              </div>
              
              <div className="relative flex justify-end mt-8">
                <button
                  onClick={() => setUploadDialogOpen(false)}
                  className="px-6 py-3 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Photo Detail Dialog */}
        {photoDetailOpen && selectedPhoto && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="relative bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl rounded-3xl p-8 w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto shadow-2xl border border-white/20 dark:border-slate-700/50">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-purple-600/5 to-pink-600/5 rounded-3xl"></div>
              <div className="relative flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 truncate pr-4">{selectedPhoto.filename}</h2>
                <button
                  onClick={() => setPhotoDetailOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl flex-shrink-0"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
              
              <div className="relative mb-6 bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                  <span className="font-medium">Uploaded:</span> {new Date(selectedPhoto.created_at).toLocaleString()}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 font-mono">
                  <span className="font-medium">File Hash:</span> {selectedPhoto.file_hash}
                </p>
              </div>
              
              {selectedPhoto.detected_objects && selectedPhoto.detected_objects.length > 0 && (
                <div className="relative mb-6">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">Detected Objects</h3>
                  <div className="flex flex-wrap gap-3">
                    {selectedPhoto.detected_objects.map((obj: string, index: number) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 text-blue-800 dark:text-blue-300 shadow-sm border border-blue-200/50 dark:border-blue-700/50"
                      >
                        {obj}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="relative flex justify-end space-x-4">
                <button
                  onClick={() => setPhotoDetailOpen(false)}
                  className="px-6 py-3 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 font-medium"
                >
                  Close
                </button>
                <button className="group relative inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-xl blur opacity-30 group-hover:opacity-50 transition-opacity"></div>
                  <ArrowDownTrayIcon className="relative w-5 h-5 mr-2" />
                  <span className="relative font-medium">Download</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <ConfirmationModal
           isOpen={deleteConfirmOpen}
           onConfirm={confirmDelete}
           onClose={cancelDelete}
           title="Delete Photo"
           message={`Are you sure you want to delete "${photoToDelete?.filename}"? This action cannot be undone.`}
           confirmText="Delete"
           cancelText="Cancel"
           isLoading={isDeleting}
           variant="danger"
         />
      </div>
    </div>
  );
};

export default PhotosPage;
