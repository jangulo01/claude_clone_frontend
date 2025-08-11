import React, { useState, useEffect } from 'react';
import { MessageSquare, ExternalLink, Clock, Hash, TrendingUp, RefreshCw, Eye, ChevronRight } from 'lucide-react';
import { useContextSearch } from '../../hooks/useContextSearch';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface SimilarConversation {
  id: string;
  title: string;
  summary: string;
  topics: string[];
  messageCount: number;
  lastActivity: Date;
  relevanceScore: number;
  commonTopics: string[];
  similarity: {
    content: number;
    topics: number;
    timeframe: number;
    overall: number;
  };
}

interface SimilarConversationsProps {
  currentConversationId: string;
  currentTopics?: string[];
  currentContent?: string;
  onSelectConversation?: (conversationId: string) => void;
  onViewConversation?: (conversationId: string) => void;
  className?: string;
  maxResults?: number;
  autoRefresh?: boolean;
  showSimilarityDetails?: boolean;
}

export const SimilarConversations: React.FC<SimilarConversationsProps> = ({
  currentConversationId,
  currentTopics = [],
  currentContent = '',
  onSelectConversation,
  onViewConversation,
  className = '',
  maxResults = 5,
  autoRefresh = true,
  showSimilarityDetails = false
}) => {
  const [similarConversations, setSimilarConversations] = useState<SimilarConversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedConversation, setExpandedConversation] = useState<string | null>(null);
  
  const { searchSimilarConversations, searching } = useContextSearch();

  useEffect(() => {
    if (autoRefresh && currentConversationId) {
      findSimilarConversations();
    }
  }, [currentConversationId, currentTopics, autoRefresh]);

  const findSimilarConversations = async () => {
    if (!currentConversationId) return;

    setLoading(true);
    setError(null);

    try {
      // Crear query de búsqueda basado en el contenido y temas actuales
      const searchQuery = createSearchQuery(currentContent, currentTopics);
      
      // Buscar conversaciones similares
      const results = await searchSimilarConversations(searchQuery);
      
      // Filtrar la conversación actual y procesar resultados
      const filtered = results
        .filter(result => result.conversationId !== currentConversationId)
        .slice(0, maxResults);
      
      const processed = await Promise.all(
        filtered.map(result => processSimilarConversation(result))
      );
      
      // Ordenar por relevancia
      const sorted = processed.sort((a, b) => b.similarity.overall - a.similarity.overall);
      
      setSimilarConversations(sorted);
      
    } catch (err) {
      console.error('Error finding similar conversations:', err);
      setError('Error al buscar conversaciones similares');
    } finally {
      setLoading(false);
    }
  };

  const createSearchQuery = (content: string, topics: string[]): string => {
    const contentWords = content
      .split(/\s+/)
      .filter(word => word.length > 3)
      .slice(0, 10)
      .join(' ');
    
    const topicsString = topics.join(' ');
    
    return `${contentWords} ${topicsString}`.trim();
  };

  const processSimilarConversation = async (result: any): Promise<SimilarConversation> => {
    // Calcular métricas de similitud
    const contentSimilarity = result.score || 0;
    const topicSimilarity = calculateTopicSimilarity(result.topics || [], currentTopics);
    const timeframeSimilarity = calculateTimeframeSimilarity(new Date(result.lastActivity));
    const overallSimilarity = (contentSimilarity * 0.5) + (topicSimilarity * 0.3) + (timeframeSimilarity * 0.2);

    return {
      id: result.conversationId,
      title: result.title || 'Conversación sin título',
      summary: result.summary || result.contextSummary || generateSummary(result.content),
      topics: result.topics || [],
      messageCount: result.messageCount || 0,
      lastActivity: new Date(result.lastActivity || result.updatedAt),
      relevanceScore: result.score || 0,
      commonTopics: findCommonTopics(result.topics || [], currentTopics),
      similarity: {
        content: contentSimilarity,
        topics: topicSimilarity,
        timeframe: timeframeSimilarity,
        overall: overallSimilarity
      }
    };
  };

  const calculateTopicSimilarity = (conversationTopics: string[], currentTopics: string[]): number => {
    if (currentTopics.length === 0 || conversationTopics.length === 0) return 0;
    
    const intersection = conversationTopics.filter(topic => 
      currentTopics.some(currentTopic => 
        currentTopic.toLowerCase().includes(topic.toLowerCase()) ||
        topic.toLowerCase().includes(currentTopic.toLowerCase())
      )
    );
    
    return intersection.length / Math.max(conversationTopics.length, currentTopics.length);
  };

  const calculateTimeframeSimilarity = (conversationDate: Date): number => {
    const now = new Date();
    const daysDiff = (now.getTime() - conversationDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysDiff <= 1) return 1.0;      // Mismo día
    if (daysDiff <= 7) return 0.8;      // Misma semana
    if (daysDiff <= 30) return 0.6;     // Mismo mes
    if (daysDiff <= 90) return 0.4;     // Último trimestre
    return 0.2;                         // Más antiguo
  };

  const findCommonTopics = (conversationTopics: string[], currentTopics: string[]): string[] => {
    return conversationTopics.filter(topic => 
      currentTopics.some(currentTopic => 
        currentTopic.toLowerCase().includes(topic.toLowerCase()) ||
        topic.toLowerCase().includes(currentTopic.toLowerCase())
      )
    );
  };

  const generateSummary = (content: string): string => {
    if (!content) return 'Sin resumen disponible';
    
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    const firstSentence = sentences[0]?.trim();
    
    if (firstSentence && firstSentence.length < 100) {
      return firstSentence + '...';
    }
    
    return content.slice(0, 100) + (content.length > 100 ? '...' : '');
  };

  const getSimilarityColor = (score: number): string => {
    if (score >= 0.8) return 'text-green-600 bg-green-50';
    if (score >= 0.6) return 'text-blue-600 bg-blue-50';
    if (score >= 0.4) return 'text-yellow-600 bg-yellow-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getSimilarityLabel = (score: number): string => {
    if (score >= 0.8) return 'Muy similar';
    if (score >= 0.6) return 'Similar';
    if (score >= 0.4) return 'Algo similar';
    return 'Poco similar';
  };

  const handleConversationClick = (conversation: SimilarConversation) => {
    if (expandedConversation === conversation.id) {
      setExpandedConversation(null);
    } else {
      setExpandedConversation(conversation.id);
    }
    onSelectConversation?.(conversation.id);
  };

  const handleViewConversation = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    onViewConversation?.(conversationId);
  };

  if (!currentConversationId) return null;

  return (
    <div className={`similar-conversations bg-white rounded-lg border ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <TrendingUp size={18} className="text-blue-600" />
          <h3 className="font-medium text-gray-900">Conversaciones Similares</h3>
          {similarConversations.length > 0 && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
              {similarConversations.length}
            </span>
          )}
        </div>
        
        <button
          onClick={findSimilarConversations}
          disabled={loading || searching}
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          title="Actualizar sugerencias"
        >
          <RefreshCw size={16} className={loading || searching ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        {loading || searching ? (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3 text-gray-600">
              <div className="animate-spin w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
              <span className="text-sm">Buscando conversaciones similares...</span>
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button
              onClick={findSimilarConversations}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
            >
              Reintentar
            </button>
          </div>
        ) : similarConversations.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare size={32} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-600 mb-1">No se encontraron conversaciones similares</p>
            <p className="text-xs text-gray-500">
              Las sugerencias aparecerán basadas en el contenido y temas de la conversación actual
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {similarConversations.map((conversation) => (
              <div
                key={conversation.id}
                className="border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all duration-200 cursor-pointer"
                onClick={() => handleConversationClick(conversation)}
              >
                <div className="p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <MessageSquare size={14} className="text-gray-600 flex-shrink-0" />
                      <h4 className="font-medium text-gray-900 text-sm truncate" title={conversation.title}>
                        {conversation.title}
                      </h4>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${getSimilarityColor(conversation.similarity.overall)}`}>
                        {Math.round(conversation.similarity.overall * 100)}%
                      </span>
                      
                      <button
                        onClick={(e) => handleViewConversation(e, conversation.id)}
                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        title="Ver conversación"
                      >
                        <ExternalLink size={12} />
                      </button>
                      
                      <ChevronRight 
                        size={14} 
                        className={`text-gray-400 transition-transform ${
                          expandedConversation === conversation.id ? 'rotate-90' : ''
                        }`} 
                      />
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-600 mb-3 line-clamp-2">
                    {conversation.summary}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock size={10} />
                        {formatDistanceToNow(conversation.lastActivity, { 
                          addSuffix: true,
                          locale: es 
                        })}
                      </span>
                      
                      <span className="flex items-center gap-1">
                        <MessageSquare size={10} />
                        {conversation.messageCount} mensajes
                      </span>
                    </div>
                    
                    <span className="text-xs text-gray-500">
                      {getSimilarityLabel(conversation.similarity.overall)}
                    </span>
                  </div>
                  
                  {/* Common Topics */}
                  {conversation.commonTopics.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {conversation.commonTopics.slice(0, 3).map(topic => (
                        <span
                          key={topic}
                          className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
                        >
                          <Hash size={8} />
                          {topic}
                        </span>
                      ))}
                      {conversation.commonTopics.length > 3 && (
                        <span className="text-xs text-gray-500 px-2 py-1">
                          +{conversation.commonTopics.length - 3} más
                        </span>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Expanded Details */}
                {expandedConversation === conversation.id && showSimilarityDetails && (
                  <div className="border-t border-gray-100 p-3 bg-gray-50">
                    <h5 className="text-xs font-medium text-gray-700 mb-2">Detalles de similitud:</h5>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div className="text-center">
                        <div className="text-gray-600 mb-1">Contenido</div>
                        <div className={`font-medium ${getSimilarityColor(conversation.similarity.content)}`}>
                          {Math.round(conversation.similarity.content * 100)}%
                        </div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-gray-600 mb-1">Temas</div>
                        <div className={`font-medium ${getSimilarityColor(conversation.similarity.topics)}`}>
                          {Math.round(conversation.similarity.topics * 100)}%
                        </div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-gray-600 mb-1">Tiempo</div>
                        <div className={`font-medium ${getSimilarityColor(conversation.similarity.timeframe)}`}>
                          {Math.round(conversation.similarity.timeframe * 100)}%
                        </div>
                      </div>
                    </div>
                    
                    {conversation.topics.length > 0 && (
                      <div className="mt-3">
                        <div className="text-xs text-gray-600 mb-1">Todos los temas:</div>
                        <div className="flex flex-wrap gap-1">
                          {conversation.topics.map(topic => (
                            <span
                              key={topic}
                              className={`px-2 py-1 text-xs rounded-full ${
                                conversation.commonTopics.includes(topic)
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};