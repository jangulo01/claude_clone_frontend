import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Filter, Clock, MessageSquare, Hash, Brain, Sparkles } from 'lucide-react';
import { useContextSearch } from '../../hooks/useContextSearch';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface SearchResult {
  id: string;
  conversationId: string;
  type: 'message' | 'conversation' | 'topic';
  title: string;
  content: string;
  snippet: string;
  relevanceScore: number;
  timestamp: Date;
  context?: {
    conversationTitle?: string;
    messageCount?: number;
    topics?: string[];
  };
}

interface ContextSearchProps {
  currentConversationId?: string;
  onSelectResult?: (result: SearchResult) => void;
  onNavigateToConversation?: (conversationId: string, messageId?: string) => void;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
  showFilters?: boolean;
}

export const ContextSearch: React.FC<ContextSearchProps> = ({
  currentConversationId,
  onSelectResult,
  onNavigateToConversation,
  className = '',
  placeholder = 'Buscar en todas las conversaciones...',
  autoFocus = false,
  showFilters = true
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchType, setSearchType] = useState<'all' | 'current' | 'semantic'>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  
  const { 
    searchSimilarConversations, 
    searchWithinConversation, 
    searching 
  } = useContextSearch();

  useEffect(() => {
    if (autoFocus && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (query.trim()) {
        performSearch();
      } else {
        setResults([]);
        setIsExpanded(false);
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [query, searchType, currentConversationId]);

  const performSearch = async () => {
    if (!query.trim()) return;

    setIsExpanded(true);
    setSelectedIndex(-1);

    try {
      let searchResults: SearchResult[] = [];

      switch (searchType) {
        case 'current':
          if (currentConversationId) {
            const currentResults = await searchWithinConversation(currentConversationId, query);
            searchResults = currentResults.map(transformToSearchResult);
          }
          break;
          
        case 'semantic':
          const semanticResults = await searchSimilarConversations(query);
          searchResults = semanticResults.map(transformToSearchResult);
          break;
          
        case 'all':
        default:
          // Combinar búsqueda semántica y en conversación actual
          const [allResults, currentResults] = await Promise.all([
            searchSimilarConversations(query),
            currentConversationId ? searchWithinConversation(currentConversationId, query) : Promise.resolve([])
          ]);
          
          searchResults = [
            ...allResults.map(r => transformToSearchResult(r, 'global')),
            ...currentResults.map(r => transformToSearchResult(r, 'current'))
          ];
          break;
      }

      // Ordenar por relevancia y eliminar duplicados
      const uniqueResults = removeDuplicates(searchResults);
      const sortedResults = uniqueResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
      
      setResults(sortedResults.slice(0, 20)); // Limitar a 20 resultados
      
    } catch (error) {
      console.error('Error performing search:', error);
      setResults([]);
    }
  };

  const transformToSearchResult = (result: any, source: 'global' | 'current' = 'global'): SearchResult => {
    return {
      id: result.id || `${result.conversationId}-${result.messageId}`,
      conversationId: result.conversationId,
      type: result.type || 'message',
      title: result.title || generateTitle(result.content),
      content: result.content,
      snippet: generateSnippet(result.content, query),
      relevanceScore: result.relevanceScore || result.score || 0.5,
      timestamp: new Date(result.timestamp || result.createdAt || Date.now()),
      context: {
        conversationTitle: result.conversationTitle,
        messageCount: result.messageCount,
        topics: result.topics || []
      }
    };
  };

  const removeDuplicates = (results: SearchResult[]): SearchResult[] => {
    const seen = new Set<string>();
    return results.filter(result => {
      const key = `${result.conversationId}-${result.id}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  };

  const generateTitle = (content: string): string => {
    const sentences = content.split(/[.!?]+/);
    const firstSentence = sentences[0]?.trim();
    if (firstSentence && firstSentence.length > 10 && firstSentence.length < 60) {
      return firstSentence + '...';
    }
    return content.slice(0, 50) + (content.length > 50 ? '...' : '');
  };

  const generateSnippet = (content: string, searchQuery: string): string => {
    const queryWords = searchQuery.toLowerCase().split(/\s+/);
    const contentLower = content.toLowerCase();
    
    // Encontrar la primera coincidencia
    let bestIndex = -1;
    let bestScore = 0;
    
    for (const word of queryWords) {
      const index = contentLower.indexOf(word);
      if (index !== -1) {
        const score = queryWords.filter(w => 
          contentLower.slice(Math.max(0, index - 50), index + 100).includes(w)
        ).length;
        
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      }
    }
    
    if (bestIndex === -1) {
      return content.slice(0, 150) + (content.length > 150 ? '...' : '');
    }
    
    const start = Math.max(0, bestIndex - 75);
    const end = Math.min(content.length, bestIndex + 75);
    const snippet = content.slice(start, end);
    
    return (start > 0 ? '...' : '') + snippet + (end < content.length ? '...' : '');
  };

  const highlightText = (text: string, searchQuery: string): React.ReactNode => {
    if (!searchQuery.trim()) return text;
    
    const queryWords = searchQuery.toLowerCase().split(/\s+/);
    let highlightedText = text;
    
    queryWords.forEach(word => {
      if (word.length > 2) {
        const regex = new RegExp(`(${word})`, 'gi');
        highlightedText = highlightedText.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
      }
    });
    
    return <span dangerouslySetInnerHTML={{ __html: highlightedText }} />;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isExpanded || results.length === 0) return;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev <= 0 ? results.length - 1 : prev - 1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          handleSelectResult(results[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsExpanded(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleSelectResult = (result: SearchResult) => {
    onSelectResult?.(result);
    onNavigateToConversation?.(result.conversationId, result.id);
    setIsExpanded(false);
    setQuery('');
  };

  const getResultIcon = (result: SearchResult) => {
    switch (result.type) {
      case 'conversation':
        return <MessageSquare size={16} className="text-blue-600" />;
      case 'topic':
        return <Hash size={16} className="text-purple-600" />;
      case 'message':
      default:
        return <MessageSquare size={16} className="text-gray-600" />;
    }
  };

  const getRelevanceColor = (score: number): string => {
    if (score >= 0.8) return 'bg-green-100 text-green-700';
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-700';
    if (score >= 0.4) return 'bg-orange-100 text-orange-700';
    return 'bg-gray-100 text-gray-700';
  };

  return (
    <div className={`context-search relative ${className}`}>
      {/* Search Input */}
      <div className="relative">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white"
          />
          
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setIsExpanded(false);
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={16} />
            </button>
          )}
          
          {searching && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
            </div>
          )}
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex items-center gap-2 mt-3">
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setSearchType('all')}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  searchType === 'all' 
                    ? 'bg-white shadow-sm text-gray-900' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Brain size={14} className="inline mr-1" />
                Todo
              </button>
              
              {currentConversationId && (
                <button
                  onClick={() => setSearchType('current')}
                  className={`px-3 py-1 text-sm rounded transition-colors ${
                    searchType === 'current' 
                      ? 'bg-white shadow-sm text-gray-900' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <MessageSquare size={14} className="inline mr-1" />
                  Actual
                </button>
              )}
              
              <button
                onClick={() => setSearchType('semantic')}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  searchType === 'semantic' 
                    ? 'bg-white shadow-sm text-gray-900' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Sparkles size={14} className="inline mr-1" />
                Semántica
              </button>
            </div>
            
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Filter size={14} />
              Avanzado
            </button>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
            <div className="text-xs text-gray-600 mb-2">Filtros adicionales próximamente...</div>
          </div>
        )}
      </div>

      {/* Results Dropdown */}
      {isExpanded && (
        <div 
          ref={resultsRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto"
        >
          {results.length === 0 && !searching ? (
            <div className="p-4 text-center text-gray-500">
              <Search size={24} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">No se encontraron resultados</p>
              <p className="text-xs mt-1">Intenta con otros términos de búsqueda</p>
            </div>
          ) : (
            <div className="py-2">
              {/* Search type indicator */}
              <div className="px-3 py-1 text-xs text-gray-500 border-b border-gray-100">
                {searchType === 'all' && 'Búsqueda en todas las conversaciones'}
                {searchType === 'current' && 'Búsqueda en conversación actual'}
                {searchType === 'semantic' && 'Búsqueda semántica inteligente'}
                {results.length > 0 && ` • ${results.length} resultado${results.length !== 1 ? 's' : ''}`}
              </div>
              
              {results.map((result, index) => (
                <div
                  key={result.id}
                  className={`px-3 py-2 cursor-pointer border-b border-gray-50 last:border-b-0 transition-colors ${
                    index === selectedIndex ? 'bg-blue-50' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleSelectResult(result)}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {getResultIcon(result)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {highlightText(result.title, query)}
                        </h4>
                        
                        <span className={`px-2 py-1 text-xs rounded-full ${getRelevanceColor(result.relevanceScore)}`}>
                          {Math.round(result.relevanceScore * 100)}%
                        </span>
                      </div>
                      
                      <p className="text-xs text-gray-600 line-clamp-2 mb-2">
                        {highlightText(result.snippet, query)}
                      </p>
                      
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock size={10} />
                          {formatDistanceToNow(result.timestamp, { 
                            addSuffix: true,
                            locale: es 
                          })}
                        </span>
                        
                        {result.context?.conversationTitle && (
                          <span className="truncate max-w-32" title={result.context.conversationTitle}>
                            {result.context.conversationTitle}
                          </span>
                        )}
                        
                        {result.context?.topics && result.context.topics.length > 0 && (
                          <div className="flex gap-1">
                            {result.context.topics.slice(0, 2).map(topic => (
                              <span key={topic} className="bg-gray-200 px-1 rounded text-xs">
                                {topic}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};