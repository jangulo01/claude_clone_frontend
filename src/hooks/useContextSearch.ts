import { useState, useCallback, useRef, useEffect } from 'react';
import { contextService } from '../services/contextService';

export interface SearchResult {
  id: string;
  conversationId: string;
  messageId?: string;
  type: 'message' | 'conversation' | 'topic' | 'artifact';
  title: string;
  content: string;
  snippet: string;
  score: number;
  relevanceScore: number;
  timestamp: Date;
  metadata?: {
    conversationTitle?: string;
    messageCount?: number;
    topics?: string[];
    artifacts?: Array<{
      id: string;
      type: string;
      title: string;
    }>;
    context?: {
      similarityType?: 'semantic' | 'keyword' | 'hybrid';
      relatedTopics?: string[];
      timeRange?: string;
    };
  };
}

export interface ConversationSearchResult {
  conversationId: string;
  title: string;
  summary: string;
  score: number;
  lastActivity: Date;
  messageCount: number;
  topics: string[];
  relevantMessages: SearchResult[];
}

interface SearchOptions {
  limit?: number;
  includeContent?: boolean;
  searchType?: 'semantic' | 'keyword' | 'hybrid';
  timeRange?: {
    start?: Date;
    end?: Date;
  };
  filters?: {
    conversationIds?: string[];
    types?: SearchResult['type'][];
    minScore?: number;
  };
}

interface UseContextSearchReturn {
  // State
  searchResults: SearchResult[];
  conversationResults: ConversationSearchResult[];
  searching: boolean;
  error: string | null;
  lastQuery: string;
  searchHistory: string[];
  
  // Search operations
  searchSimilarConversations: (query: string, options?: SearchOptions) => Promise<ConversationSearchResult[]>;
  searchWithinConversation: (conversationId: string, query: string, options?: SearchOptions) => Promise<SearchResult[]>;
  searchGlobal: (query: string, options?: SearchOptions) => Promise<SearchResult[]>;
  searchByTopic: (topic: string, options?: SearchOptions) => Promise<SearchResult[]>;
  
  // Semantic operations
  findSimilarMessages: (messageContent: string, options?: SearchOptions) => Promise<SearchResult[]>;
  findRelatedTopics: (topic: string) => Promise<string[]>;
  getSuggestedQueries: (partialQuery: string) => Promise<string[]>;
  
  // Context operations
  getConversationContext: (conversationId: string, messageId?: string) => Promise<SearchResult[]>;
  buildMessageContext: (conversationId: string, newMessage: string) => Promise<SearchResult[]>;
  
  // Utilities
  clearResults: () => void;
  clearHistory: () => void;
  addToHistory: (query: string) => void;
  exportResults: () => string;
}

export function useContextSearch(): UseContextSearchReturn {
  // State
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [conversationResults, setConversationResults] = useState<ConversationSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  // Refs
  const abortControllerRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, { results: any; timestamp: number }>>(new Map());
  const historyRef = useRef<string[]>([]);

  // Load search history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('contextSearchHistory');
      if (saved) {
        const history = JSON.parse(saved);
        setSearchHistory(history);
        historyRef.current = history;
      }
    } catch (err) {
      console.warn('Failed to load search history:', err);
    }
  }, []);

  // Save search history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('contextSearchHistory', JSON.stringify(searchHistory));
    } catch (err) {
      console.warn('Failed to save search history:', err);
    }
  }, [searchHistory]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const getCacheKey = (operation: string, query: string, options?: SearchOptions): string => {
    return `${operation}_${query}_${JSON.stringify(options || {})}`;
  };

  const getCachedResult = (key: string, maxAge: number = 5 * 60 * 1000) => {
    const cached = cacheRef.current.get(key);
    if (cached && Date.now() - cached.timestamp < maxAge) {
      return cached.results;
    }
    return null;
  };

  const setCachedResult = (key: string, results: any) => {
    cacheRef.current.set(key, {
      results,
      timestamp: Date.now()
    });

    // Clean old cache entries (keep last 50)
    if (cacheRef.current.size > 50) {
      const entries = Array.from(cacheRef.current.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      cacheRef.current.clear();
      entries.slice(0, 50).forEach(([key, value]) => {
        cacheRef.current.set(key, value);
      });
    }
  };

  const executeSearch = async <T>(
    operation: string,
    searchFn: () => Promise<T>,
    query: string,
    options?: SearchOptions
  ): Promise<T> => {
    // Cancel any ongoing search
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    
    setSearching(true);
    setError(null);
    setLastQuery(query);

    try {
      // Check cache first
      const cacheKey = getCacheKey(operation, query, options);
      const cached = getCachedResult(cacheKey);
      if (cached) {
        return cached;
      }

      // Execute search
      const results = await searchFn();
      
      // Cache results
      setCachedResult(cacheKey, results);
      
      // Add to history if it's a new query
      if (query.trim() && !historyRef.current.includes(query.trim())) {
        addToHistory(query.trim());
      }

      return results;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err; // Re-throw abort errors
      }
      
      const errorMessage = err instanceof Error ? err.message : 'Search failed';
      setError(errorMessage);
      throw err;
    } finally {
      setSearching(false);
      abortControllerRef.current = null;
    }
  };

  const searchSimilarConversations = useCallback(async (
    query: string,
    options: SearchOptions = {}
  ): Promise<ConversationSearchResult[]> => {
    const results = await executeSearch(
      'similarConversations',
      async () => {
        const response = await contextService.searchSimilarConversations(query, {
          ...options,
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      query,
      options
    );

    setConversationResults(results);
    return results;
  }, []);

  const searchWithinConversation = useCallback(async (
    conversationId: string,
    query: string,
    options: SearchOptions = {}
  ): Promise<SearchResult[]> => {
    const results = await executeSearch(
      'withinConversation',
      async () => {
        const response = await contextService.searchWithinConversation(conversationId, query, {
          ...options,
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      query,
      options
    );

    setSearchResults(results);
    return results;
  }, []);

  const searchGlobal = useCallback(async (
    query: string,
    options: SearchOptions = {}
  ): Promise<SearchResult[]> => {
    const results = await executeSearch(
      'global',
      async () => {
        const response = await contextService.searchGlobal(query, {
          ...options,
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      query,
      options
    );

    setSearchResults(results);
    return results;
  }, []);

  const searchByTopic = useCallback(async (
    topic: string,
    options: SearchOptions = {}
  ): Promise<SearchResult[]> => {
    const results = await executeSearch(
      'byTopic',
      async () => {
        const response = await contextService.searchByTopic(topic, {
          ...options,
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      topic,
      options
    );

    setSearchResults(results);
    return results;
  }, []);

  const findSimilarMessages = useCallback(async (
    messageContent: string,
    options: SearchOptions = {}
  ): Promise<SearchResult[]> => {
    return await executeSearch(
      'similarMessages',
      async () => {
        const response = await contextService.findSimilarMessages(messageContent, {
          ...options,
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      messageContent,
      options
    );
  }, []);

  const findRelatedTopics = useCallback(async (topic: string): Promise<string[]> => {
    return await executeSearch(
      'relatedTopics',
      async () => {
        const response = await contextService.findRelatedTopics(topic, {
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      topic
    );
  }, []);

  const getSuggestedQueries = useCallback(async (partialQuery: string): Promise<string[]> => {
    if (partialQuery.length < 2) return [];

    try {
      // Check cache for suggestions
      const cacheKey = getCacheKey('suggestions', partialQuery);
      const cached = getCachedResult(cacheKey, 10 * 60 * 1000); // Cache for 10 minutes
      if (cached) return cached;

      const suggestions = await contextService.getSuggestedQueries(partialQuery, {
        signal: abortControllerRef.current?.signal
      });

      setCachedResult(cacheKey, suggestions);
      return suggestions;
    } catch (err) {
      console.warn('Failed to get suggested queries:', err);
      return [];
    }
  }, []);

  const getConversationContext = useCallback(async (
    conversationId: string,
    messageId?: string
  ): Promise<SearchResult[]> => {
    return await executeSearch(
      'conversationContext',
      async () => {
        const response = await contextService.getConversationContext(conversationId, messageId, {
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      `${conversationId}_${messageId || 'latest'}`
    );
  }, []);

  const buildMessageContext = useCallback(async (
    conversationId: string,
    newMessage: string
  ): Promise<SearchResult[]> => {
    return await executeSearch(
      'messageContext',
      async () => {
        const response = await contextService.buildMessageContext(conversationId, newMessage, {
          signal: abortControllerRef.current?.signal
        });
        return response;
      },
      `${conversationId}_${newMessage.slice(0, 50)}`
    );
  }, []);

  const clearResults = useCallback(() => {
    setSearchResults([]);
    setConversationResults([]);
    setError(null);
    setLastQuery('');
  }, []);

  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    historyRef.current = [];
    try {
      localStorage.removeItem('contextSearchHistory');
    } catch (err) {
      console.warn('Failed to clear search history:', err);
    }
  }, []);

  const addToHistory = useCallback((query: string) => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery || historyRef.current.includes(trimmedQuery)) return;

    const newHistory = [trimmedQuery, ...historyRef.current.slice(0, 19)]; // Keep last 20
    setSearchHistory(newHistory);
    historyRef.current = newHistory;
  }, []);

  const exportResults = useCallback((): string => {
    const exportData = {
      searchResults,
      conversationResults,
      lastQuery,
      timestamp: new Date().toISOString(),
      metadata: {
        totalResults: searchResults.length + conversationResults.length,
        query: lastQuery,
        searchType: 'context'
      }
    };

    return JSON.stringify(exportData, null, 2);
  }, [searchResults, conversationResults, lastQuery]);

  return {
    // State
    searchResults,
    conversationResults,
    searching,
    error,
    lastQuery,
    searchHistory,
    
    // Search operations
    searchSimilarConversations,
    searchWithinConversation,
    searchGlobal,
    searchByTopic,
    
    // Semantic operations
    findSimilarMessages,
    findRelatedTopics,
    getSuggestedQueries,
    
    // Context operations
    getConversationContext,
    buildMessageContext,
    
    // Utilities
    clearResults,
    clearHistory,
    addToHistory,
    exportResults
  };
}