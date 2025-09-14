import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchPhotos } from '../../store/slices/photosSlice';

// Custom SVG Icons
const UserGroupIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
  </svg>
);

const UserIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const SearchIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const HeartIcon = ({ className = "w-6 h-6", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const EyeSlashIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
  </svg>
);

interface Person {
  id: string;
  name: string;
  photoCount: number;
  thumbnailUrl?: string;
  isFavorite: boolean;
  isHidden: boolean;
  lastSeen: string;
  birthDate?: string;
}

const PeoplePage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const dispatch = useAppDispatch();
  const { photos, isLoading } = useAppSelector((state) => state.photos);

  useEffect(() => {
    dispatch(fetchPhotos({ page: 1, limit: 100 }));
  }, [dispatch]);

  // Mock people data - in a real app, this would come from face recognition AI
  const mockPeople: Person[] = [
    {
      id: '1',
      name: 'John Doe',
      photoCount: 45,
      isFavorite: true,
      isHidden: false,
      lastSeen: '2024-01-15',
      birthDate: '1990-05-15'
    },
    {
      id: '2',
      name: 'Jane Smith',
      photoCount: 32,
      isFavorite: false,
      isHidden: false,
      lastSeen: '2024-01-12'
    },
    {
      id: '3',
      name: 'Mike Johnson',
      photoCount: 28,
      isFavorite: true,
      isHidden: false,
      lastSeen: '2024-01-10'
    },
    {
      id: '4',
      name: 'Sarah Wilson',
      photoCount: 19,
      isFavorite: false,
      isHidden: false,
      lastSeen: '2024-01-08'
    },
    {
      id: '5',
      name: 'Unknown Person',
      photoCount: 12,
      isFavorite: false,
      isHidden: true,
      lastSeen: '2024-01-05'
    }
  ];

  const filteredPeople = mockPeople.filter(person => {
    const matchesSearch = person.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesVisibility = showHidden || !person.isHidden;
    return matchesSearch && matchesVisibility;
  });

  const favoritePeople = filteredPeople.filter(person => person.isFavorite);
  const regularPeople = filteredPeople.filter(person => !person.isFavorite && !person.isHidden);
  const hiddenPeople = filteredPeople.filter(person => person.isHidden);

  const toggleFavorite = (personId: string) => {
    // In a real app, this would update the backend
    console.log('Toggle favorite for person:', personId);
  };

  const toggleHidden = (personId: string) => {
    // In a real app, this would update the backend
    console.log('Toggle hidden for person:', personId);
  };

  const PersonCard: React.FC<{ person: Person }> = ({ person }) => (
    <div className="relative group cursor-pointer hover:scale-[1.02] transition-all duration-300">
      <div className="bg-gradient-to-br from-white/90 to-amber-50/90 dark:from-slate-800/90 dark:to-amber-900/20 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 dark:border-slate-700/20 overflow-hidden hover:shadow-2xl hover:border-amber-500/30 dark:hover:border-amber-400/30 transition-all duration-300">
        <div className="relative">
          {person.thumbnailUrl ? (
            <img 
              src={person.thumbnailUrl} 
              alt={person.name}
              className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-48 bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/20 dark:to-orange-900/20 flex items-center justify-center">
              <div className="w-20 h-20 bg-gradient-to-br from-amber-200 to-orange-300 dark:from-amber-600 dark:to-orange-700 rounded-full flex items-center justify-center">
                <UserIcon className="w-10 h-10 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Action buttons */}
          <div className="absolute top-3 right-3 flex space-x-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(person.id);
              }}
              className={`p-2 rounded-xl backdrop-blur-md shadow-lg border border-white/20 ${
                person.isFavorite
                  ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-red-500/25'
                  : 'bg-white/20 text-white hover:bg-white/30 hover:shadow-white/25'
              } transition-all duration-200 hover:scale-110`}
            >
              <HeartIcon className="w-4 h-4" filled={person.isFavorite} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleHidden(person.id);
              }}
              className="p-2 rounded-xl bg-white/20 text-white hover:bg-white/30 backdrop-blur-md shadow-lg border border-white/20 transition-all duration-200 hover:scale-110 hover:shadow-white/25"
            >
              <EyeSlashIcon className="w-4 h-4" />
            </button>
          </div>
          
          {person.isFavorite && (
            <div className="absolute top-3 left-3">
              <div className="p-1.5 bg-gradient-to-r from-red-500 to-pink-500 rounded-lg shadow-lg">
                <HeartIcon className="w-4 h-4 text-white" filled />
              </div>
            </div>
          )}
        </div>
        
        <div className="p-5">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-lg bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent group-hover:from-amber-600 group-hover:to-orange-600 transition-all duration-300">
            {person.name}
          </h3>
          <p className="text-sm text-amber-600 dark:text-amber-400 mb-3 font-medium">
            {person.photoCount} photos
          </p>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 space-y-1">
            <span className="bg-amber-100 dark:bg-amber-900/30 px-2 py-1 rounded-lg">Last seen {new Date(person.lastSeen).toLocaleDateString()}</span>
            {person.birthDate && (
              <span className="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-1 rounded-lg">Born {new Date(person.birthDate).toLocaleDateString()}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const PersonSection: React.FC<{ title: string; people: Person[]; icon: React.ReactNode }> = ({ title, people, icon }) => {
    if (people.length === 0) return null;
    
    return (
      <div className="mb-12">
        <div className="flex items-center mb-6">
          <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl mr-4 shadow-lg shadow-amber-500/25">
            {icon}
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
            {title}
          </h2>
          <span className="ml-3 px-3 py-1.5 bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 text-amber-700 dark:text-amber-400 text-sm font-semibold rounded-full shadow-sm">
            {people.length}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
          {people.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 dark:from-slate-900 dark:via-amber-900/20 dark:to-orange-900/20 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-amber-400/30 to-orange-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-orange-300/10 to-amber-400/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Header */}
      <div className="relative bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-700/20 shadow-lg shadow-amber-500/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/25">
                <UserGroupIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 dark:from-amber-400 dark:via-orange-400 dark:to-red-400 bg-clip-text text-transparent">
                  People
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">
                  Discover and organize photos by the people in them
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowHidden(!showHidden)}
                className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 hover:scale-105 ${
                  showHidden
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25 hover:shadow-xl hover:shadow-amber-500/30'
                    : 'bg-white/60 dark:bg-slate-700/60 backdrop-blur-sm border border-white/20 dark:border-slate-600/20 text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700/80 hover:shadow-lg hover:shadow-amber-500/10'
                }`}
              >
                {showHidden ? 'Hide Hidden' : 'Show Hidden'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Search Bar */}
        <div className="relative mb-8">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <SearchIcon className="w-5 h-5 text-amber-500 dark:text-amber-400" />
          </div>
          <input
            type="text"
            placeholder="Search people..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-14 pr-6 py-5 bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border border-white/20 dark:border-slate-700/20 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 shadow-xl shadow-amber-500/10 transition-all duration-300 hover:shadow-2xl hover:shadow-amber-500/15 text-lg font-medium"
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="group bg-gradient-to-br from-white/80 to-amber-50/80 dark:from-slate-800/80 dark:to-amber-900/20 backdrop-blur-xl border border-white/20 dark:border-slate-700/20 rounded-3xl p-6 shadow-xl shadow-amber-500/10 hover:shadow-2xl hover:shadow-amber-500/20 transition-all duration-300 hover:scale-105">
            <div className="flex items-center">
              <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/25 group-hover:shadow-xl group-hover:shadow-amber-500/30 transition-all duration-300">
                <UserGroupIcon className="w-7 h-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">Total People</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-400 dark:to-orange-400 bg-clip-text text-transparent">{mockPeople.length}</p>
              </div>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-white/80 to-red-50/80 dark:from-slate-800/80 dark:to-red-900/20 backdrop-blur-xl border border-white/20 dark:border-slate-700/20 rounded-3xl p-6 shadow-xl shadow-red-500/10 hover:shadow-2xl hover:shadow-red-500/20 transition-all duration-300 hover:scale-105">
            <div className="flex items-center">
              <div className="w-14 h-14 bg-gradient-to-br from-red-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-500/25 group-hover:shadow-xl group-hover:shadow-red-500/30 transition-all duration-300">
                <HeartIcon className="w-7 h-7 text-white" filled />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">Favorites</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 dark:from-red-400 dark:to-pink-400 bg-clip-text text-transparent">{favoritePeople.length}</p>
              </div>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-white/80 to-gray-50/80 dark:from-slate-800/80 dark:to-gray-900/20 backdrop-blur-xl border border-white/20 dark:border-slate-700/20 rounded-3xl p-6 shadow-xl shadow-gray-500/10 hover:shadow-2xl hover:shadow-gray-500/20 transition-all duration-300 hover:scale-105">
            <div className="flex items-center">
              <div className="w-14 h-14 bg-gradient-to-br from-gray-500 to-slate-600 rounded-2xl flex items-center justify-center shadow-lg shadow-gray-500/25 group-hover:shadow-xl group-hover:shadow-gray-500/30 transition-all duration-300">
                <EyeSlashIcon className="w-7 h-7 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">Hidden</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-gray-600 to-slate-600 dark:from-gray-400 dark:to-slate-400 bg-clip-text text-transparent">{hiddenPeople.length}</p>
              </div>
            </div>
          </div>
          <div className="group bg-gradient-to-br from-white/80 to-purple-50/80 dark:from-slate-800/80 dark:to-purple-900/20 backdrop-blur-xl border border-white/20 dark:border-slate-700/20 rounded-3xl p-6 shadow-xl shadow-purple-500/10 hover:shadow-2xl hover:shadow-purple-500/20 transition-all duration-300 hover:scale-105">
            <div className="flex items-center">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:shadow-xl group-hover:shadow-purple-500/30 transition-all duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">Total Photos</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 dark:from-purple-400 dark:to-indigo-400 bg-clip-text text-transparent">
                  {mockPeople.reduce((sum, p) => sum + p.photoCount, 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent border-t-amber-500 border-r-orange-500"></div>
              <div className="absolute inset-0 animate-ping rounded-full h-16 w-16 border-4 border-amber-500/20"></div>
            </div>
          </div>
        ) : filteredPeople.length === 0 ? (
          <div className="text-center py-16">
            <div className="bg-gradient-to-br from-amber-50/80 to-orange-50/80 dark:from-slate-800/50 dark:to-amber-900/20 p-16 rounded-3xl border border-amber-100/50 dark:border-slate-700/20 shadow-2xl backdrop-blur-xl inline-block">
              <UserGroupIcon className="w-24 h-24 mb-8 mx-auto text-amber-400 dark:text-amber-500" />
              <h3 className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-400 dark:to-orange-400 bg-clip-text text-transparent mb-4">
                {searchQuery ? 'No people found' : 'No people detected yet'}
              </h3>
              <p className="text-base text-slate-600 dark:text-slate-400 font-medium">
                {searchQuery 
                  ? 'Try adjusting your search terms'
                  : 'Upload photos with people to see face recognition results here'
                }
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-12 pb-8">
            <PersonSection 
              title="⭐ Favorites" 
              people={favoritePeople} 
              icon={<HeartIcon className="w-6 h-6 text-white" filled />}
            />
            
            <PersonSection 
              title="👥 People" 
              people={regularPeople} 
              icon={<UserGroupIcon className="w-6 h-6 text-white" />}
            />
            
            {showHidden && (
              <PersonSection 
                title="🙈 Hidden" 
                people={hiddenPeople} 
                icon={<EyeSlashIcon className="w-6 h-6 text-white" />}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PeoplePage;