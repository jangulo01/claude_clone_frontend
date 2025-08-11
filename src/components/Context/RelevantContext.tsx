import React, { useState, useEffect, useMemo } from 'react';
import { Brain, MessageSquare, Clock, Hash, ChevronDown, ChevronUp, Eye, Link, Lightbulb, History } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface ContextItem {
  id: string;
  type: 'message' | 'summary' | 'topic' | 'reference';
  conversationId: string;
  content: string;
  timestamp: Date;
  relevanceScore: number;
  source: {
    conversationTitle?: string;
    messageIndex?: number;
    role?: 'user' | 'assistant' | 'system';
  };
  metadata?: {
    topics?: string[];
    artifacts?: Array<{
      id: string;
      type: string;
      title: string;
    }>;
    references?: string[];
  };
}

interface RelevantContextProps {
  conversationId: string;
  currentMessage?: string;
  contextItems: ContextItem[];
  onSelectContext?: (item: ContextItem) => void;
  onNavigateToSource?: (conversationId: string, messageId?: string) => void;
  className?: string;
  maxItems?: number;
  groupByConversation?: boolean;
  showMetadata?: boolean;
  autoUpdate?: boolean;
}

export const RelevantContext: React.FC<RelevantContextProps> = ({
  conversationId,
  currentMessage,
  contextItems,
  onSelectContext,
  onNavigateToSource,
  className = '',
  maxItems = 10,
  groupByConversation = true,
  showMetadata = true,
  autoUpdate = true
}) => {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'message' | 'summary' | 'topic'>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'time' | 'type'>('relevance');

  // Filtrar y ordenar items de contexto
  const processedItems = useMemo(() => {
    let filtered = contextItems.filter(item => {
      if (filterType === 'all') return true;
      return item.type === filterType;
    });

    // Ordenar
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'relevance':
          return b.relevanceScore - a.relevanceScore;
        case 'time':
          return b.timestamp.getTime() - a.timestamp.getTime();
        case 'type':
          return a.type.localeCompare(b.type);
        default:
          return b.relevanceScore - a.relevanceScore;
      }
    });

    return filtered.slice(0, maxItems);
  }, [contextItems, filterType, sortBy, maxItems]);

  // Agrupar por conversación si está habilitado
  const groupedItems = useMemo(() => {
    if (!groupByConversation) {
      return { [conversationId]: processedItems };
    }

    const groups: { [key: string]: ContextItem[] } = {};
    processedItems.forEach(item => {
      const key = item.conversationId;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });

    return groups;
  }, [processedItems, groupByConversation, conversationId]);

  const toggleItemExpansion = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const handleItemClick = (item: ContextItem) => {
    setSelectedItem(item.id === selectedItem ? null : item.id);
    onSelectContext?.(item);
  };

  const handleNavigateToSource = (item: ContextItem) => {
    onNavigateToSource?.(item.conversationId, item.id);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'message':
        return <MessageSquare size={14} className="text-blue-600" />;
      case 'summary':
        return <Brain size={14} className="text-purple-600" />;
      case 'topic':
        return <Hash size={14} className="text-green-600" />;
      case 'reference':
        return <Link size={14} className="text-orange-600" />;
      default:
        return <Lightbulb size={14} className="text-gray-600" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'message':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'summary':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'topic':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'reference':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-100 text-green-800';
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-800';
    if (score >= 0.4) return 'bg-orange-100 text-orange-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getRoleIcon = (role?: string) => {
    switch (role) {
      case 'user':
        return '👤';
      case 'assistant':
        return '🤖';
      case 'system':
        return '⚙️';
      default:
        return '💬';
    }
  };

  const truncateText = (text: string, maxLength: number = 150) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  };

  const ContextItemComponent: React.FC<{ 
    item: ContextItem; 
    conversationTitle?: string;
  }> = ({ item, conversationTitle }) => {
    const isExpanded = expandedItems.has(item.id);
    const isSelected = selectedItem === item.id;
    const isFromCurrentConversation = item.conversationId === conversationId;

    return (
      <div
        className={`border rounded-lg transition-all duration-200 cursor-pointer ${
          isSelected 
            ? 'border-blue-300 bg-blue-50 shadow-sm' 
            : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
        }`}
        onClick={() => handleItemClick(item)}
      >
        <div className="p-3">
          {/* Header */}
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {getTypeIcon(item.type)}
              
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className={`px-2 py-1 text-xs rounded-full border ${getTypeColor(item.type)}`}>
                  {item.type}
                </span>
                
                {item.source.role && (
                  <span className="text-xs flex items-center gap-1">
                    <span>{getRoleIcon(item.source.role)}</span>
                    {item.source.role}
                  </span>
                )}
                
                {!isFromCurrentConversation && conversationTitle && (
                  <span className="text-xs text-gray-500 truncate max-w-32" title={conversationTitle}>
                    {conversationTitle}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2 ml-2">
              <span className={`px-2 py-1 text-xs rounded-full ${getRelevanceColor(item.relevanceScore)}`}>
                {Math.round(item.relevanceScore * 100)}%
              </span>
              
              {!isFromCurrentConversation && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavigateToSource(item);
                  }}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                  title="Ir al origen"
                >
                  <Link size={12} />
                </button>
              )}
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleItemExpansion(item.id);
                }}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              >
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </div>
          
          {/* Content */}
          <div className="mb-3">
            <p className="text-sm text-gray-700 leading-relaxed">
              {isExpanded ? item.content : truncateText(item.content)}
            </p>
          </div>
          
          {/* Metadata */}
          {showMetadata && item.metadata && (
            <div className="space-y-2">
              {/* Topics */}
              {item.metadata.topics && item.metadata.topics.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.metadata.topics.slice(0, isExpanded ? undefined : 3).map(topic => (
                    <span
                      key={topic}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                    >
                      #{topic}
                    </span>
                  ))}
                  {!isExpanded && item.metadata.topics.length > 3 && (
                    <span className="text-xs text-gray-500 px-2 py-1">
                      +{item.metadata.topics.length - 3} más
                    </span>
                  )}
                </div>
              )}
              
              {/* Artifacts */}
              {item.metadata.artifacts && item.metadata.artifacts.length > 0 && isExpanded && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-600">Artefactos relacionados:</div>
                  {item.metadata.artifacts.map(artifact => (
                    <div key={artifact.id} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
                        {artifact.type}
                      </span>
                      <span className="truncate">{artifact.title}</span>
                    </div>
                  ))}
                </div>
              )}
              
              {/* References */}
              {item.metadata.references && item.metadata.references.length > 0 && isExpanded && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-600">Referencias:</div>
                  {item.metadata.references.map((ref, index) => (
                    <div key={index} className="text-xs text-blue-600 hover:text-blue-800 cursor-pointer">
                      {ref}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {/* Footer */}
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Clock size={10} />
                {formatDistanceToNow(item.timestamp, { 
                  addSuffix: true,
                  locale: es 
                })}
              </span>
              
              {item.source.messageIndex !== undefined && (
                <span className="flex items-center gap-1">
                  <History size={10} />
                  Mensaje #{item.source.messageIndex}
                </span>
              )}
            </div>
            
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleItemClick(item);
              }}
              className="text-xs text-blue-600 hover:text-blue-800 transition-colors"
            >
              <Eye size={12} className="inline mr-1" />
              {isSelected ? 'Ocultar' : 'Ver detalles'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (processedItems.length === 0) {
    return (
      <div className={`relevant-context bg-white rounded-lg border p-6 text-center ${className}`}>
        <Brain size={32} className="mx-auto text-gray-300 mb-3" />
        <h3 className="text-sm font-medium text-gray-900 mb-1">
          No hay contexto relevante
        </h3>
        <p className="text-xs text-gray-500">
          El contexto aparecerá aquí basado en la conversación actual
        </p>
      </div>
    );
  }

  return (
    <div className={`relevant-context bg-white rounded-lg border ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-purple-600" />
          <h3 className="font-medium text-gray-900">Contexto Relevante</h3>
          <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs">
            {processedItems.length}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="text-xs border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">Todos</option>
            <option value="message">Mensajes</option>
            <option value="summary">Resúmenes</option>
            <option value="topic">Temas</option>
          </select>
          
          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-purple-500"
          >
            <option value="relevance">Relevancia</option>
            <option value="time">Tiempo</option>
            <option value="type">Tipo</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {Object.entries(groupedItems).map(([convId, items]) => (
          <div key={convId} className="space-y-3">
            {groupByConversation && Object.keys(groupedItems).length > 1 && (
              <div className="flex items-center gap-2 py-2 border-b border-gray-100">
                <MessageSquare size={14} className="text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  {convId === conversationId ? 'Conversación actual' : items[0]?.source.conversationTitle || 'Otra conversación'}
                </span>
                <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                  {items.length}
                </span>
              </div>
            )}
            
            <div className="space-y-3">
              {items.map(item => (
                <ContextItemComponent
                  key={item.id}
                  item={item}
                  conversationTitle={item.source.conversationTitle}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};