import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  MessageSquare, 
  MoreHorizontal, 
  Edit3, 
  Trash2, 
  Archive, 
  Star,
  Clock,
  Filter,
  X,
  ChevronLeft,
  Calendar,
  Tag
} from 'lucide-react';
import { useConversations } from '../../hooks/useConversations';
import { useContextSearch } from '../../hooks/useContextSearch';
import { Conversation } from '../../types/chat';
import { cn } from '../../utils/helpers';
import { formatDistanceToNow, isToday, isYesterday, format } from 'date-fns';

interface ConversationSidebarProps {
  isOpen: boolean;
  currentConversationId: string | null;
  onConversationSelect: (conversationId: string) => void;
  onNewConversation: () => void;
  onToggleSidebar: () => void;
}

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  isEditing: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onArchive: () => void;
  onToggleStar: () => void;
  onTitleUpdate: (title: string) => void;
  onCancelEdit: () => void;
}

const ConversationItem: React.FC<ConversationItemProps> = ({
  conversation,
  isActive,
  isEditing,
  onSelect,
  onEdit,
  onDelete,
  onArchive,
  onToggleStar,
  onTitleUpdate,
  onCancelEdit
}) => {
  const [editTitle, setEditTitle] = useState(conversation.title || '');
  const [showMenu, setShowMenu] = useState(false);
  const editInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTitleSubmit = () => {
    if (editTitle.trim() && editTitle.trim() !== conversation.title) {
      onTitleUpdate(editTitle.trim());
    }
    onCancelEdit();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSubmit();
    } else if (e.key === 'Escape') {
      setEditTitle(conversation.title || '');
      onCancelEdit();
    }
  };

  const formatDate = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  const lastMessagePreview = conversation.lastMessage?.content?.slice(0, 60) + 
    (conversation.lastMessage?.content?.length > 60 ? '...' : '');

  return (
    <div
      className={cn(
        'group relative p-3 border-l-2 cursor-pointer transition-all duration-200',
        isActive 
          ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 dark:border-blue-400' 
          : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-800'
      )}
      onClick={!isEditing ? onSelect : undefined}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              ref={editInputRef}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={handleKeyDown}
              className="w-full p-1 text-sm font-medium bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Conversation title..."
            />
          ) : (
            <h3 className={cn(
              'text-sm font-medium truncate',
              isActive 
                ? 'text-blue-900 dark:text-blue-100' 
                : 'text-gray-900 dark:text-gray-100'
            )}>
              {conversation.title || 'New Conversation'}
            </h3>
          )}

          <div className="flex items-center space-x-2 mt-1">
            <time className={cn(
              'text-xs',
              isActive 
                ? 'text-blue-600 dark:text-blue-300' 
                : 'text-gray-500 dark:text-gray-400'
            )}>
              {formatDate(new Date(conversation.updatedAt))}
            </time>
            
            {conversation.messageCount > 0 && (
              <span className={cn(
                'text-xs px-1.5 py-0.5 rounded-full',
                isActive
                  ? 'bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              )}>
                {conversation.messageCount}
              </span>
            )}

            {conversation.isStarred && (
              <Star className="w-3 h-3 text-yellow-500 fill-current" />
            )}

            {conversation.isArchived && (
              <Archive className="w-3 h-3 text-gray-400" />
            )}
          </div>

          {lastMessagePreview && (
            <p className={cn(
              'text-xs mt-1 truncate',
              isActive 
                ? 'text-blue-700 dark:text-blue-200' 
                : 'text-gray-600 dark:text-gray-400'
            )}>
              {lastMessagePreview}
            </p>
          )}

          {conversation.tags && conversation.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {conversation.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded"
                >
                  <Tag className="w-2 h-2 mr-1" />
                  {tag}
                </span>
              ))}
              {conversation.tags.length > 2 && (
                <span className="text-xs text-gray-400">+{conversation.tags.length - 2}</span>
              )}
            </div>
          )}
        </div>

        {/* Action Menu */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className={cn(
              'p-1 rounded transition-colors',
              showMenu || isActive
                ? 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700'
                : 'text-gray-400 dark:text-gray-500 opacity-0 group-hover:opacity-100 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            )}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMenu && (
            <div
              ref={menuRef}
              className="absolute right-0 top-8 z-10 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar();
                  setShowMenu(false);
                }}
                className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Star className={cn(
                  'w-4 h-4 mr-2',
                  conversation.isStarred && 'fill-current text-yellow-500'
                )} />
                {conversation.isStarred ? 'Unstar' : 'Star'}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                  setShowMenu(false);
                }}
                className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Edit3 className="w-4 h-4 mr-2" />
                Rename
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onArchive();
                  setShowMenu(false);
                }}
                className="w-full flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Archive className="w-4 h-4 mr-2" />
                {conversation.isArchived ? 'Unarchive' : 'Archive'}
              </button>

              <div className="border-t border-gray-200 dark:border-gray-700 my-1" />

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                  setShowMenu(false);
                }}
                className="w-full flex items-center px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  isOpen,
  currentConversationId,
  onConversationSelect,
  onNewConversation,
  onToggleSidebar
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterBy, setFilterBy] = useState<'all' | 'starred' | 'archived'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'alphabetical' | 'oldest'>('recent');
  const [showFilters, setShowFilters] = useState(false);

  const {
    conversations,
    loading,
    error,
    createConversation,
    updateConversation,
    deleteConversation,
    archiveConversation,
    starConversation,
    refreshConversations
  } = useConversations();

  const { searchSimilarConversations } = useContextSearch();

  // Filter and sort conversations
  const filteredConversations = useMemo(() => {
    let filtered = conversations.filter(conv => {
      // Filter by type
      if (filterBy === 'starred' && !conv.isStarred) return false;
      if (filterBy === 'archived' && !conv.isArchived) return false;
      if (filterBy === 'all' && conv.isArchived) return false;

      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          conv.title?.toLowerCase().includes(query) ||
          conv.lastMessage?.content?.toLowerCase().includes(query) ||
          conv.tags?.some(tag => tag.toLowerCase().includes(query))
        );
      }

      return true;
    });

    // Sort conversations
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'alphabetical':
          return (a.title || '').localeCompare(b.title || '');
        case 'oldest':
          return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        case 'recent':
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return filtered;
  }, [conversations, searchQuery, filterBy, sortBy]);

  // Group conversations by date
  const groupedConversations = useMemo(() => {
    const groups: { [key: string]: Conversation[] } = {};
    
    filteredConversations.forEach(conv => {
      const date = new Date(conv.updatedAt);
      let groupKey: string;

      if (isToday(date)) {
        groupKey = 'Today';
      } else if (isYesterday(date)) {
        groupKey = 'Yesterday';
      } else {
        groupKey = format(date, 'MMMM yyyy');
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(conv);
    });

    return groups;
  }, [filteredConversations]);

  const handleNewConversation = async () => {
    try {
      await createConversation();
      onNewConversation();
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  const handleTitleUpdate = async (conversationId: string, title: string) => {
    try {
      await updateConversation(conversationId, { title });
      setEditingId(null);
    } catch (error) {
      console.error('Error updating conversation title:', error);
    }
  };

  const handleDelete = async (conversationId: string) => {
    if (window.confirm('Are you sure you want to delete this conversation?')) {
      try {
        await deleteConversation(conversationId);
        if (currentConversationId === conversationId) {
          onNewConversation();
        }
      } catch (error) {
        console.error('Error deleting conversation:', error);
      }
    }
  };

  const handleArchive = async (conversationId: string) => {
    try {
      await archiveConversation(conversationId);
    } catch (error) {
      console.error('Error archiving conversation:', error);
    }
  };

  const handleStar = async (conversationId: string) => {
    try {
      await starConversation(conversationId);
    } catch (error) {
      console.error('Error starring conversation:', error);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Conversations
          </h2>
          <button
            onClick={onToggleSidebar}
            className="p-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* New Conversation Button */}
        <button
          onClick={handleNewConversation}
          className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Chat
        </button>
      </div>

      {/* Search and Filters */}
      <div className="p-4 space-y-3 border-b border-gray-200 dark:border-gray-700">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
        >
          <Filter className="w-4 h-4 mr-1" />
          Filters
        </button>

        {/* Filters */}
        {showFilters && (
          <div className="space-y-2">
            <div className="flex space-x-2">
              {(['all', 'starred', 'archived'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setFilterBy(filter)}
                  className={cn(
                    'px-3 py-1 text-xs rounded-full transition-colors',
                    filterBy === filter
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  )}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full p-2 text-sm bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="recent">Most Recent</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        )}
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400">
            Loading conversations...
          </div>
        )}

        {error && (
          <div className="p-4 text-center text-red-600 dark:text-red-400">
            Error loading conversations
            <button
              onClick={refreshConversations}
              className="block mx-auto mt-2 text-sm underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filteredConversations.length === 0 && (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400">
            {searchQuery ? 'No conversations found' : 'No conversations yet'}
          </div>
        )}

        {!loading && !error && Object.entries(groupedConversations).map(([groupKey, groupConversations]) => (
          <div key={groupKey}>
            <div className="sticky top-0 bg-gray-50 dark:bg-gray-800 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {groupKey}
              </h3>
            </div>
            
            {groupConversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                conversation={conversation}
                isActive={conversation.id === currentConversationId}
                isEditing={editingId === conversation.id}
                onSelect={() => onConversationSelect(conversation.id)}
                onEdit={() => setEditingId(conversation.id)}
                onDelete={() => handleDelete(conversation.id)}
                onArchive={() => handleArchive(conversation.id)}
                onToggleStar={() => handleStar(conversation.id)}
                onTitleUpdate={(title) => handleTitleUpdate(conversation.id, title)}
                onCancelEdit={() => setEditingId(null)}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
          {filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
};