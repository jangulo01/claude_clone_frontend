import React, { useState, useEffect, useMemo } from 'react';
import { Search, MessageSquare, Calendar, Hash, X, Filter } from 'lucide-react';
import { useContextSearch } from '../../hooks/useContextSearch';
import { conversationService } from '../../services/conversationService';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface Conversation {
  id: string;
  title: string;
  lastMessage?: string;
  updatedAt: Date;
  messageCount: number;
  topics: string[];
  relevanceScore?: number;
}

interface ConversationHistoryProps {
  currentConversationId?: string;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  className?: string;
}

export const ConversationHistory: React.FC<ConversationHistoryProps> = ({
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  className = ''
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  const { searchSimilarConversations, searching } = useContextSearch();

  // Cargar conversaciones al montar
  useEffect(() => {
    loadConversations();
  }, []);

  // Filtrar conversaciones cuando cambia la búsqueda o filtros
  useEffect(() => {
    filterConversations();
  }, [conversations, searchQuery, selectedTopic]);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const data = await conversationService.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterConversations = async () => {
    let filtered = [...conversations];

    // Búsqueda semántica si hay query
    if (searchQuery.trim()) {
      try {
        const semanticResults = await searchSimilarConversations(searchQuery);
        
        // Combinar resultados semánticos con búsqueda de texto
        const semanticIds = new Set(semanticResults.map(r => r.conversationId));
        const textMatches = conversations.filter(conv => 
          conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conv.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase())
        );

        // Merge y priorizar por relevancia
        const combinedResults = new Map<string, Conversation>();
        
        // Agregar matches semánticos con score
        semanticResults.forEach(result => {
          const conv = conversations.find(c => c.id === result.conversationId);
          if (conv) {
            combinedResults.set(conv.id, {
              ...conv,
              relevanceScore: result.score
            });
          }
        });

        // Agregar matches de texto sin score semántico
        textMatches.forEach(conv => {
          if (!combinedResults.has(conv.id)) {
            combinedResults.set(conv.id, {
              ...conv,
              relevanceScore: 0.5 // Score medio para matches de texto
            });
          }
        });

        filtered = Array.from(combinedResults.values())
          .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));

      } catch (error) {
        console.error('Error in semantic search:', error);
        // Fallback a búsqueda de texto simple
        filtered = conversations.filter(conv => 
          conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          conv.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
    }

    // Filtrar por topic
    if (selectedTopic) {
      filtered = filtered.filter(conv => 
        conv.topics.includes(selectedTopic)
      );
    }

    setFilteredConversations(filtered);
  };

  // Obtener todos los topics únicos
  const availableTopics = useMemo(() => {
    const topicsSet = new Set<string>();
    conversations.forEach(conv => {
      conv.topics.forEach(topic => topicsSet.add(topic));
    });
    return Array.from(topicsSet).sort();
  }, [conversations]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedTopic('');
  };

  const groupConversationsByDate = (conversations: Conversation[]) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    
    const lastMonth = new Date(today);
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const groups: { [key: string]: Conversation[] } = {
      'Hoy': [],
      'Ayer': [],
      'Última semana': [],
      'Último mes': [],
      'Más antiguas': []
    };

    conversations.forEach(conv => {
      const convDate = new Date(conv.updatedAt);
      
      if (convDate.toDateString() === today.toDateString()) {
        groups['Hoy'].push(conv);
      } else if (convDate.toDateString() === yesterday.toDateString()) {
        groups['Ayer'].push(conv);
      } else if (convDate > lastWeek) {
        groups['Última semana'].push(conv);
      } else if (convDate > lastMonth) {
        groups['Último mes'].push(conv);
      } else {
        groups['Más antiguas'].push(conv);
      }
    });

    // Eliminar grupos vacíos
    Object.keys(groups).forEach(key => {
      if (groups[key].length === 0) {
        delete groups[key];
      }
    });

    return groups;
  };

  const groupedConversations = groupConversationsByDate(filteredConversations);

  const ConversationItem: React.FC<{ conversation: Conversation }> = ({ conversation }) => {
    const isActive = conversation.id === currentConversationId;
    const hasRelevanceScore = conversation.relevanceScore !== undefined;

    return (
      <div
        className={`
          group cursor-pointer rounded-lg p-3 transition-all duration-200
          ${isActive 
            ? 'bg-blue-50 border-l-4 border-l-blue-500' 
            : 'hover:bg-gray-50 hover:shadow-sm'
          }
          ${hasRelevanceScore ? 'ring-1 ring-blue-200' : ''}
        `}
        onClick={() => onSelectConversation(conversation.id)}
      >
        <div className="flex items-start gap-3">
          <div className="mt-1 flex-shrink-0">
            <MessageSquare 
              size={16} 
              className={`
                ${isActive ? 'text-blue-600' : 'text-gray-400'}
                ${hasRelevanceScore ? 'text-blue-500' : ''}
              `} 
            />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h4 className={`
                text-sm font-medium truncate
                ${isActive ? 'text-blue-900' : 'text-gray-900'}
              `}>
                {conversation.title}
              </h4>
              
              {hasRelevanceScore && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                  {Math.round((conversation.relevanceScore || 0) * 100)}%
                </span>
              )}
            </div>
            
            {conversation.lastMessage && (
              <p className="text-xs text-gray-500 line-clamp-2 mb-2">
                {conversation.lastMessage}
              </p>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDistanceToNow(new Date(conversation.updatedAt), { 
                    addSuffix: true,
                    locale: es 
                  })}
                </span>
                
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <MessageSquare size={12} />
                  {conversation.messageCount}
                </span>
              </div>
            </div>
            
            {/* Topics */}
            {conversation.topics.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {conversation.topics.slice(0, 3).map(topic => (
                  <span
                    key={topic}
                    className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full"
                  >
                    {topic}
                  </span>
                ))}
                {conversation.topics.length > 3 && (
                  <span className="text-xs text-gray-400">
                    +{conversation.topics.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`h-full flex flex-col bg-white ${className}`}>
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Conversaciones
          </h2>
          <button
            onClick={onNewConversation}
            className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
          >
            Nueva
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search 
            size={18} 
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" 
          />
          <input
            type="text"
            placeholder="Buscar conversaciones..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
          {(searchQuery || selectedTopic) && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="mt-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800"
          >
            <Filter size={14} />
            Filtros
            {selectedTopic && (
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                1
              </span>
            )}
          </button>

          {showFilters && (
            <div className="mt-2 p-3 bg-gray-50 rounded-lg">
              <label className="block text-xs font-medium text-gray-700 mb-2">
                Filtrar por tema:
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full text-sm border border-gray-300 rounded px-3 py-1 focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Todos los temas</option>
                {availableTopics.map(topic => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Search status */}
        {searching && (
          <div className="mt-2 text-xs text-blue-600 flex items-center gap-2">
            <div className="animate-spin w-3 h-3 border border-blue-600 border-t-transparent rounded-full"></div>
            Buscando...
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center">
            <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
            <p className="text-sm text-gray-500">Cargando conversaciones...</p>
          </div>
        ) : Object.keys(groupedConversations).length === 0 ? (
          <div className="p-4 text-center">
            {searchQuery ? (
              <div>
                <Search size={48} className="mx-auto text-gray-300 mb-3" />
                <h3 className="text-sm font-medium text-gray-900 mb-1">
                  No se encontraron conversaciones
                </h3>
                <p className="text-xs text-gray-500">
                  Intenta con otros términos de búsqueda
                </p>
              </div>
            ) : (
              <div>
                <MessageSquare size={48} className="mx-auto text-gray-300 mb-3" />
                <h3 className="text-sm font-medium text-gray-900 mb-1">
                  No hay conversaciones
                </h3>
                <p className="text-xs text-gray-500 mb-3">
                  Inicia una nueva conversación para comenzar
                </p>
                <button
                  onClick={onNewConversation}
                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Nueva conversación
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-2">
            {Object.entries(groupedConversations).map(([group, conversations]) => (
              <div key={group} className="mb-6">
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {group}
                </h3>
                <div className="space-y-1">
                  {conversations.map(conversation => (
                    <ConversationItem 
                      key={conversation.id} 
                      conversation={conversation} 
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search results info */}
      {searchQuery && filteredConversations.length > 0 && (
        <div className="flex-shrink-0 px-4 py-2 bg-blue-50 border-t text-xs text-blue-700">
          {filteredConversations.length} conversación(es) encontrada(s)
          {filteredConversations.some(c => c.relevanceScore !== undefined) && (
            <span className="ml-2">• Ordenadas por relevancia</span>
          )}
        </div>
      )}
    </div>
  );
};