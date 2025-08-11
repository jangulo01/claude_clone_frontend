import React, { useState, useMemo } from 'react';
import { Search, Filter, Grid, List, Code, Eye, Calendar, Download, Trash2, Edit3, Copy, Star, StarOff } from 'lucide-react';
import { ArtifactRenderer, Artifact } from './ArtifactRenderer';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface ArtifactGalleryProps {
  artifacts: Artifact[];
  onSelectArtifact?: (artifact: Artifact) => void;
  onUpdateArtifact?: (artifact: Artifact) => void;
  onDeleteArtifact?: (artifactId: string) => void;
  onDuplicateArtifact?: (artifact: Artifact) => void;
  className?: string;
  showSearch?: boolean;
  showFilters?: boolean;
  allowSelection?: boolean;
  viewMode?: 'grid' | 'list';
}

export const ArtifactGallery: React.FC<ArtifactGalleryProps> = ({
  artifacts,
  onSelectArtifact,
  onUpdateArtifact,
  onDeleteArtifact,
  onDuplicateArtifact,
  className = '',
  showSearch = true,
  showFilters = true,
  allowSelection = true,
  viewMode: initialViewMode = 'grid'
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'type'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialViewMode);
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // Filtrar y ordenar artefactos
  const filteredAndSortedArtifacts = useMemo(() => {
    let filtered = artifacts.filter(artifact => {
      const matchesSearch = searchQuery === '' || 
        artifact.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        artifact.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        artifact.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === 'all' || artifact.type === typeFilter;
      const matchesLanguage = languageFilter === 'all' || artifact.language === languageFilter;

      return matchesSearch && matchesType && matchesLanguage;
    });

    // Ordenar
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'date':
        default:
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [artifacts, searchQuery, typeFilter, languageFilter, sortBy, sortOrder]);

  // Obtener tipos únicos
  const availableTypes = useMemo(() => {
    const types = new Set(artifacts.map(a => a.type));
    return Array.from(types).sort();
  }, [artifacts]);

  // Obtener lenguajes únicos
  const availableLanguages = useMemo(() => {
    const languages = new Set(artifacts.map(a => a.language).filter(Boolean));
    return Array.from(languages).sort();
  }, [artifacts]);

  const handleArtifactClick = (artifact: Artifact) => {
    if (allowSelection) {
      setSelectedArtifact(artifact);
      onSelectArtifact?.(artifact);
    }
  };

  const toggleFavorite = (artifactId: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(artifactId)) {
      newFavorites.delete(artifactId);
    } else {
      newFavorites.add(artifactId);
    }
    setFavorites(newFavorites);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'code': return <Code size={16} className="text-blue-600" />;
      case 'html': return <Eye size={16} className="text-green-600" />;
      case 'react': return <Code size={16} className="text-blue-500" />;
      case 'svg': return <Code size={16} className="text-purple-600" />;
      case 'markdown': return <Edit3 size={16} className="text-gray-600" />;
      case 'mermaid': return <Eye size={16} className="text-indigo-600" />;
      default: return <Code size={16} className="text-gray-600" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'code': return 'bg-blue-100 text-blue-700';
      case 'html': return 'bg-green-100 text-green-700';
      case 'react': return 'bg-blue-100 text-blue-700';
      case 'svg': return 'bg-purple-100 text-purple-700';
      case 'markdown': return 'bg-gray-100 text-gray-700';
      case 'mermaid': return 'bg-indigo-100 text-indigo-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const ArtifactCard: React.FC<{ artifact: Artifact }> = ({ artifact }) => {
    const isFavorite = favorites.has(artifact.id);
    
    return (
      <div className="group bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {getTypeIcon(artifact.type)}
              <h3 
                className="font-medium text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors"
                onClick={() => handleArtifactClick(artifact)}
                title={artifact.title}
              >
                {artifact.title}
              </h3>
            </div>
            
            <div className="flex items-center gap-1 ml-2">
              <button
                onClick={() => toggleFavorite(artifact.id)}
                className={`p-1 rounded hover:bg-gray-100 transition-colors ${
                  isFavorite ? 'text-yellow-500' : 'text-gray-400'
                }`}
                title={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              >
                {isFavorite ? <Star size={14} /> : <StarOff size={14} />}
              </button>
              
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                {onDuplicateArtifact && (
                  <button
                    onClick={() => onDuplicateArtifact(artifact)}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100 transition-colors"
                    title="Duplicar"
                  >
                    <Copy size={14} />
                  </button>
                )}
                
                {onDeleteArtifact && (
                  <button
                    onClick={() => onDeleteArtifact(artifact.id)}
                    className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-gray-100 transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {artifact.description && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">
              {artifact.description}
            </p>
          )}
        </div>

        {/* Preview */}
        <div 
          className="h-32 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors relative overflow-hidden"
          onClick={() => handleArtifactClick(artifact)}
        >
          {artifact.type === 'html' || artifact.type === 'react' || artifact.type === 'svg' ? (
            <div className="p-2 h-full">
              <ArtifactRenderer
                artifact={artifact}
                showControls={false}
                className="h-full border-0"
              />
            </div>
          ) : (
            <div className="p-3 h-full overflow-hidden">
              <pre className="text-xs text-gray-700 font-mono leading-relaxed">
                {artifact.content.slice(0, 200)}
                {artifact.content.length > 200 && '...'}
              </pre>
            </div>
          )}
          
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-200 flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <Eye size={24} className="text-white drop-shadow-lg" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(artifact.type)}`}>
                {artifact.type}
              </span>
              
              {artifact.language && (
                <span className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded-full">
                  {artifact.language}
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar size={12} />
              <span title={artifact.updatedAt.toLocaleString()}>
                {formatDistanceToNow(new Date(artifact.updatedAt), { 
                  addSuffix: true,
                  locale: es 
                })}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ArtifactListItem: React.FC<{ artifact: Artifact }> = ({ artifact }) => {
    const isFavorite = favorites.has(artifact.id);
    
    return (
      <div className="group bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all duration-200">
        <div className="p-4">
          <div className="flex items-center gap-4">
            {/* Icon and basic info */}
            <div className="flex-shrink-0">
              {getTypeIcon(artifact.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 
                  className="font-medium text-gray-900 cursor-pointer hover:text-blue-600 transition-colors"
                  onClick={() => handleArtifactClick(artifact)}
                >
                  {artifact.title}
                </h3>
                
                <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(artifact.type)}`}>
                  {artifact.type}
                </span>
                
                {artifact.language && (
                  <span className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded-full">
                    {artifact.language}
                  </span>
                )}
              </div>
              
              {artifact.description && (
                <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                  {artifact.description}
                </p>
              )}
              
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDistanceToNow(new Date(artifact.updatedAt), { 
                    addSuffix: true,
                    locale: es 
                  })}
                </span>
                
                <span>
                  {artifact.content.length} caracteres
                </span>
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => toggleFavorite(artifact.id)}
                className={`p-2 rounded hover:bg-gray-100 transition-colors ${
                  isFavorite ? 'text-yellow-500' : 'text-gray-400'
                }`}
                title={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              >
                {isFavorite ? <Star size={16} /> : <StarOff size={16} />}
              </button>
              
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                {onDuplicateArtifact && (
                  <button
                    onClick={() => onDuplicateArtifact(artifact)}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100 transition-colors"
                    title="Duplicar"
                  >
                    <Copy size={16} />
                  </button>
                )}
                
                <button
                  onClick={() => handleArtifactClick(artifact)}
                  className="p-2 text-gray-400 hover:text-blue-600 rounded hover:bg-gray-100 transition-colors"
                  title="Ver"
                >
                  <Eye size={16} />
                </button>
                
                {onDeleteArtifact && (
                  <button
                    onClick={() => onDeleteArtifact(artifact.id)}
                    className="p-2 text-gray-400 hover:text-red-600 rounded hover:bg-gray-100 transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`artifact-gallery ${className}`}>
      {/* Header */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Galería de Artefactos
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {filteredAndSortedArtifacts.length} de {artifacts.length} artefactos
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${
                  viewMode === 'grid' 
                    ? 'bg-white shadow-sm text-gray-900' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Vista en cuadrícula"
              >
                <Grid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${
                  viewMode === 'list' 
                    ? 'bg-white shadow-sm text-gray-900' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
                title="Vista en lista"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Search and filters */}
        {(showSearch || showFilters) && (
          <div className="flex flex-col gap-3">
            {showSearch && (
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar artefactos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
            
            {showFilters && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Filter size={14} />
                  Filtros
                  {(typeFilter !== 'all' || languageFilter !== 'all') && (
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                      {(typeFilter !== 'all' ? 1 : 0) + (languageFilter !== 'all' ? 1 : 0)}
                    </span>
                  )}
                </button>
                
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'date' | 'title' | 'type')}
                  className="text-sm border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="date">Ordenar por fecha</option>
                  <option value="title">Ordenar por título</option>
                  <option value="type">Ordenar por tipo</option>
                </select>
                
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                >
                  {sortOrder === 'asc' ? '↑ Ascendente' : '↓ Descendente'}
                </button>
              </div>
            )}
            
            {/* Filters panel */}
            {showFiltersPanel && (
              <div className="p-4 bg-gray-50 rounded-lg border">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tipo de artefacto
                    </label>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">Todos los tipos</option>
                      {availableTypes.map(type => (
                        <option key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lenguaje
                    </label>
                    <select
                      value={languageFilter}
                      onChange={(e) => setLanguageFilter(e.target.value)}
                      className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">Todos los lenguajes</option>
                      {availableLanguages.map(language => (
                        <option key={language} value={language}>
                          {language}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {filteredAndSortedArtifacts.length === 0 ? (
        <div className="text-center py-12">
          <Code size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery ? 'No se encontraron artefactos' : 'No hay artefactos'}
          </h3>
          <p className="text-gray-600">
            {searchQuery 
              ? 'Intenta con otros términos de búsqueda o ajusta los filtros'
              : 'Los artefactos aparecerán aquí cuando los crees en el chat'
            }
          </p>
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredAndSortedArtifacts.map(artifact => (
                <ArtifactCard key={artifact.id} artifact={artifact} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAndSortedArtifacts.map(artifact => (
                <ArtifactListItem key={artifact.id} artifact={artifact} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Selected artifact modal */}
      {selectedArtifact && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <ArtifactRenderer
              artifact={selectedArtifact}
              onUpdate={onUpdateArtifact}
              onDelete={onDeleteArtifact}
              showControls={true}
              fullscreen={false}
              onToggleFullscreen={() => setSelectedArtifact(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};