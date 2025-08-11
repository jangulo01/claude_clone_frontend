import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { 
  ContextSearchResult, 
  ConversationContextResult, 
  ContextItem 
} from '../services/contextService';

interface SearchQuery {
  id: string;
  query: string;
  timestamp: Date;
  resultCount: number;
  searchType: 'semantic' | 'keyword' | 'hybrid';
}

interface ContextState {
  // Search results
  searchResults: ContextSearchResult[];
  conversationResults: ConversationContextResult[];
  contextItems: ContextItem[];
  
  // Current state
  currentQuery: string;
  searchHistory: SearchQuery[];
  isSearching: boolean;
  error: string | null;
  
  // Context building
  currentContext: {
    conversationId: string | null;
    items: ContextItem[];
    summary: string;
    relevantTopics: string[];
    totalScore: number;
    lastUpdated?: Date;
  };
  
  // Cached data
  cache: {
    embeddings: Record<string, number[]>; // messageId -> embedding
    similarities: Record<string, ContextSearchResult[]>; // query -> results
    topics: Record<string, string[]>; // topic -> related topics
    suggestions: Record<string, string[]>; // partial query -> suggestions
  };
  
  // Settings
  settings: {
    searchType: 'semantic' | 'keyword' | 'hybrid';
    maxResults: number;
    cacheTimeout: number; // minutes
    enableAutoContext: boolean;
    contextMaxLength: number;
    similarityThreshold: number;
    topicExtractionEnabled: boolean;
    searchHistoryLimit: number;
  };
  
  // UI state
  ui: {
    selectedResultId: string | null;
    expandedConversations: Set<string>;
    showContextDetails: boolean;
    groupResults: boolean;
    sortBy: 'relevance' | 'date' | 'type';
    filterType: 'all' | 'message' | 'conversation' | 'topic' | 'artifact';
  };
  
  // Analytics
  analytics: {
    totalSearches: number;
    averageResultsPerSearch: number;
    mostSearchedTopics: Array<{
      topic: string;
      count: number;
      lastSearched: Date;
    }>;
    searchPatterns: Array<{
      query: string;
      frequency: number;
      avgRelevance: number;
    }>;
    contextUsageStats: {
      totalContextBuilds: number;
      averageContextLength: number;
      mostUsedSources: Array<{
        type: string;
        count: number;
      }>;
    };
  };
}

interface ContextActions {
  // Search operations
  setSearchResults: (results: ContextSearchResult[]) => void;
  setConversationResults: (results: ConversationContextResult[]) => void;
  addSearchQuery: (query: string, resultCount: number, searchType: 'semantic' | 'keyword' | 'hybrid') => void;
  clearSearchResults: () => void;
  
  // Context operations
  setContextItems: (items: ContextItem[]) => void;
  updateCurrentContext: (context: Partial<ContextState['currentContext']>) => void;
  clearCurrentContext: () => void;
  addContextItem: (item: ContextItem) => void;
  removeContextItem: (id: string) => void;
  
  // State management
  setCurrentQuery: (query: string) => void;
  setSearching: (isSearching: boolean) => void;
  setError: (error: string | null) => void;
  
  // Cache management
  setCacheEmbedding: (messageId: string, embedding: number[]) => void;
  getCacheEmbedding: (messageId: string) => number[] | null;
  setCacheSimilarities: (query: string, results: ContextSearchResult[]) => void;
  getCacheSimilarities: (query: string) => ContextSearchResult[] | null;
  setCacheTopics: (topic: string, relatedTopics: string[]) => void;
  getCacheTopics: (topic: string) => string[] | null;
  setCacheSuggestions: (partialQuery: string, suggestions: string[]) => void;
  getCacheSuggestions: (partialQuery: string) => string[] | null;
  clearCache: (type?: 'embeddings' | 'similarities' | 'topics' | 'suggestions') => void;
  cleanExpiredCache: () => void;
  
  // Settings
  updateSettings: (settings: Partial<ContextState['settings']>) => void;
  resetSettings: () => void;
  
  // UI state
  setSelectedResult: (id: string | null) => void;
  toggleConversationExpansion: (conversationId: string) => void;
  setUISettings: (ui: Partial<ContextState['ui']>) => void;
  
  // Analytics
  updateAnalytics: (analytics: Partial<ContextState['analytics']>) => void;
  recordSearch: (query: string, resultCount: number, avgRelevance: number) => void;
  recordContextBuild: (contextLength: number, sources: string[]) => void;
  
  // Utility actions
  getFilteredResults: () => ContextSearchResult[];
  getSortedResults: (results: ContextSearchResult[]) => ContextSearchResult[];
  getRecentQueries: (limit?: number) => SearchQuery[];
  getPopularTopics: (limit?: number) => string[];
  exportSearchHistory: () => any;
  importSearchHistory: (data: any) => void;
  clearAll: () => void;
}

type ContextStore = ContextState & ContextActions;

const defaultSettings: ContextState['settings'] = {
  searchType: 'hybrid',
  maxResults: 50,
  cacheTimeout: 30,
  enableAutoContext: true,
  contextMaxLength: 4000,
  similarityThreshold: 0.7,
  topicExtractionEnabled: true,
  searchHistoryLimit: 100
};

const defaultUI: ContextState['ui'] = {
  selectedResultId: null,
  expandedConversations: new Set(),
  showContextDetails: false,
  groupResults: true,
  sortBy: 'relevance',
  filterType: 'all'
};

const defaultCurrentContext: ContextState['currentContext'] = {
  conversationId: null,
  items: [],
  summary: '',
  relevantTopics: [],
  totalScore: 0
};

const defaultAnalytics: ContextState['analytics'] = {
  totalSearches: 0,
  averageResultsPerSearch: 0,
  mostSearchedTopics: [],
  searchPatterns: [],
  contextUsageStats: {
    totalContextBuilds: 0,
    averageContextLength: 0,
    mostUsedSources: []
  }
};

export const contextStore = create<ContextStore>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // Initial state
        searchResults: [],
        conversationResults: [],
        contextItems: [],
        currentQuery: '',
        searchHistory: [],
        isSearching: false,
        error: null,
        currentContext: defaultCurrentContext,
        cache: {
          embeddings: {},
          similarities: {},
          topics: {},
          suggestions: {}
        },
        settings: defaultSettings,
        ui: defaultUI,
        analytics: defaultAnalytics,

        // Search operations
        setSearchResults: (results) => set((state) => {
          state.searchResults = results;
          state.error = null;
        }),

        setConversationResults: (results) => set((state) => {
          state.conversationResults = results;
          state.error = null;
        }),

        addSearchQuery: (query, resultCount, searchType) => set((state) => {
          const searchQuery: SearchQuery = {
            id: `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            query,
            timestamp: new Date(),
            resultCount,
            searchType
          };
          
          // Add to history
          state.searchHistory.unshift(searchQuery);
          
          // Limit history size
          if (state.searchHistory.length > state.settings.searchHistoryLimit) {
            state.searchHistory = state.searchHistory.slice(0, state.settings.searchHistoryLimit);
          }
          
          // Update analytics
          state.analytics.totalSearches++;
          
          // Update average results per search
          const totalResults = state.searchHistory.reduce((sum, sq) => sum + sq.resultCount, 0);
          state.analytics.averageResultsPerSearch = totalResults / state.searchHistory.length;
        }),

        clearSearchResults: () => set((state) => {
          state.searchResults = [];
          state.conversationResults = [];
          state.currentQuery = '';
          state.error = null;
        }),

        // Context operations
        setContextItems: (items) => set((state) => {
          state.contextItems = items;
          state.error = null;
        }),

        updateCurrentContext: (context) => set((state) => {
          state.currentContext = {
            ...state.currentContext,
            ...context,
            lastUpdated: new Date()
          };
        }),

        clearCurrentContext: () => set((state) => {
          state.currentContext = defaultCurrentContext;
        }),

        addContextItem: (item) => set((state) => {
          const existingIndex = state.contextItems.findIndex(existing => existing.id === item.id);
          if (existingIndex >= 0) {
            state.contextItems[existingIndex] = item;
          } else {
            state.contextItems.push(item);
            // Sort by relevance
            state.contextItems.sort((a, b) => b.relevanceScore - a.relevanceScore);
          }
        }),

        removeContextItem: (id) => set((state) => {
          state.contextItems = state.contextItems.filter(item => item.id !== id);
        }),

        // State management
        setCurrentQuery: (query) => set((state) => {
          state.currentQuery = query;
        }),

        setSearching: (isSearching) => set((state) => {
          state.isSearching = isSearching;
          if (isSearching) {
            state.error = null;
          }
        }),

        setError: (error) => set((state) => {
          state.error = error;
          state.isSearching = false;
        }),

        // Cache management
        setCacheEmbedding: (messageId, embedding) => set((state) => {
          state.cache.embeddings[messageId] = embedding;
        }),

        getCacheEmbedding: (messageId) => {
          const state = get();
          return state.cache.embeddings[messageId] || null;
        },

        setCacheSimilarities: (query, results) => set((state) => {
          state.cache.similarities[query] = results;
        }),

        getCacheSimilarities: (query) => {
          const state = get();
          return state.cache.similarities[query] || null;
        },

        setCacheTopics: (topic, relatedTopics) => set((state) => {
          state.cache.topics[topic] = relatedTopics;
        }),

        getCacheTopics: (topic) => {
          const state = get();
          return state.cache.topics[topic] || null;
        },

        setCacheSuggestions: (partialQuery, suggestions) => set((state) => {
          state.cache.suggestions[partialQuery] = suggestions;
        }),

        getCacheSuggestions: (partialQuery) => {
          const state = get();
          return state.cache.suggestions[partialQuery] || null;
        },

        clearCache: (type) => set((state) => {
          if (!type) {
            state.cache = {
              embeddings: {},
              similarities: {},
              topics: {},
              suggestions: {}
            };
          } else {
            state.cache[type] = {};
          }
        }),

        cleanExpiredCache: () => set((state) => {
          // For now, we don't have timestamps on cache entries
          // This could be implemented by storing cache entries with timestamps
          // and removing entries older than the cache timeout
        }),

        // Settings
        updateSettings: (settings) => set((state) => {
          state.settings = { ...state.settings, ...settings };
        }),

        resetSettings: () => set((state) => {
          state.settings = defaultSettings;
        }),

        // UI state
        setSelectedResult: (id) => set((state) => {
          state.ui.selectedResultId = id;
        }),

        toggleConversationExpansion: (conversationId) => set((state) => {
          if (state.ui.expandedConversations.has(conversationId)) {
            state.ui.expandedConversations.delete(conversationId);
          } else {
            state.ui.expandedConversations.add(conversationId);
          }
        }),

        setUISettings: (ui) => set((state) => {
          state.ui = { ...state.ui, ...ui };
        }),

        // Analytics
        updateAnalytics: (analytics) => set((state) => {
          state.analytics = { ...state.analytics, ...analytics };
        }),

        recordSearch: (query, resultCount, avgRelevance) => set((state) => {
          // Update search patterns
          const existingPattern = state.analytics.searchPatterns.find(p => p.query === query);
          if (existingPattern) {
            existingPattern.frequency++;
            existingPattern.avgRelevance = (existingPattern.avgRelevance + avgRelevance) / 2;
          } else {
            state.analytics.searchPatterns.push({
              query,
              frequency: 1,
              avgRelevance
            });
          }
          
          // Sort search patterns by frequency
          state.analytics.searchPatterns.sort((a, b) => b.frequency - a.frequency);
          
          // Keep top 50 patterns
          if (state.analytics.searchPatterns.length > 50) {
            state.analytics.searchPatterns = state.analytics.searchPatterns.slice(0, 50);
          }
        }),

        recordContextBuild: (contextLength, sources) => set((state) => {
          const stats = state.analytics.contextUsageStats;
          
          // Update context build stats
          stats.totalContextBuilds++;
          stats.averageContextLength = 
            (stats.averageContextLength * (stats.totalContextBuilds - 1) + contextLength) / stats.totalContextBuilds;
          
          // Update source usage
          sources.forEach(source => {
            const existingSource = stats.mostUsedSources.find(s => s.type === source);
            if (existingSource) {
              existingSource.count++;
            } else {
              stats.mostUsedSources.push({ type: source, count: 1 });
            }
          });
          
          // Sort sources by usage
          stats.mostUsedSources.sort((a, b) => b.count - a.count);
          
          // Keep top 10 sources
          if (stats.mostUsedSources.length > 10) {
            stats.mostUsedSources = stats.mostUsedSources.slice(0, 10);
          }
        }),

        // Utility actions
        getFilteredResults: () => {
          const state = get();
          let results = [...state.searchResults];
          
          if (state.ui.filterType !== 'all') {
            results = results.filter(result => result.type === state.ui.filterType);
          }
          
          return get().getSortedResults(results);
        },

        getSortedResults: (results) => {
          const state = get();
          const sortedResults = [...results];
          
          switch (state.ui.sortBy) {
            case 'relevance':
              sortedResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
              break;
            case 'date':
              sortedResults.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
              break;
            case 'type':
              sortedResults.sort((a, b) => a.type.localeCompare(b.type));
              break;
          }
          
          return sortedResults;
        },

        getRecentQueries: (limit = 10) => {
          const state = get();
          return state.searchHistory.slice(0, limit);
        },

        getPopularTopics: (limit = 10) => {
          const state = get();
          return state.analytics.mostSearchedTopics
            .slice(0, limit)
            .map(topic => topic.topic);
        },

        exportSearchHistory: () => {
          const state = get();
          return {
            searchHistory: state.searchHistory,
            analytics: state.analytics,
            exportedAt: new Date().toISOString(),
            version: '1.0'
          };
        },

        importSearchHistory: (data) => set((state) => {
          if (data.searchHistory) {
            state.searchHistory = data.searchHistory.map((query: any) => ({
              ...query,
              timestamp: new Date(query.timestamp)
            }));
          }
          
          if (data.analytics) {
            state.analytics = {
              ...state.analytics,
              ...data.analytics,
              mostSearchedTopics: data.analytics.mostSearchedTopics?.map((topic: any) => ({
                ...topic,
                lastSearched: new Date(topic.lastSearched)
              })) || []
            };
          }
        }),

        clearAll: () => set((state) => {
          state.searchResults = [];
          state.conversationResults = [];
          state.contextItems = [];
          state.currentQuery = '';
          state.searchHistory = [];
          state.isSearching = false;
          state.error = null;
          state.currentContext = defaultCurrentContext;
          state.cache = {
            embeddings: {},
            similarities: {},
            topics: {},
            suggestions: {}
          };
          state.ui = defaultUI;
          state.analytics = defaultAnalytics;
        })
      })),
      {
        name: 'context-store',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          searchHistory: state.searchHistory,
          settings: state.settings,
          ui: {
            ...state.ui,
            selectedResultId: null, // Don't persist selected result
            expandedConversations: new Set() // Don't persist expanded state
          },
          analytics: state.analytics,
          cache: {
            topics: state.cache.topics, // Persist topics cache
            suggestions: state.cache.suggestions // Persist suggestions cache
            // Don't persist embeddings and similarities (too large)
          }
        }),
        version: 1,
        migrate: (persistedState: any, version: number) => {
          if (version === 0) {
            return {
              ...persistedState,
              settings: { ...defaultSettings, ...persistedState.settings },
              analytics: { ...defaultAnalytics, ...persistedState.analytics },
              cache: {
                embeddings: {},
                similarities: {},
                topics: persistedState.cache?.topics || {},
                suggestions: persistedState.cache?.suggestions || {}
              }
            };
          }
          return persistedState;
        }
      }
    )
  )
);

// Selectors for common use cases
export const contextSelectors = {
  getSelectedResult: (state: ContextStore) => 
    state.ui.selectedResultId 
      ? state.searchResults.find(r => r.id === state.ui.selectedResultId) 
      : null,
  
  getRecentSearches: (state: ContextStore, limit = 5) =>
    state.searchHistory.slice(0, limit),
  
  getContextSummary: (state: ContextStore) => ({
    totalItems: state.contextItems.length,
    averageRelevance: state.contextItems.length > 0 
      ? state.contextItems.reduce((sum, item) => sum + item.relevanceScore, 0) / state.contextItems.length 
      : 0,
    topTopics: state.currentContext.relevantTopics.slice(0, 5),
    totalScore: state.currentContext.totalScore
  }),
  
  getSearchStats: (state: ContextStore) => ({
    totalSearches: state.analytics.totalSearches,
    averageResults: state.analytics.averageResultsPerSearch,
    topQueries: state.analytics.searchPatterns.slice(0, 5),
    cacheSize: Object.keys(state.cache.embeddings).length + 
                Object.keys(state.cache.similarities).length +
                Object.keys(state.cache.topics).length +
                Object.keys(state.cache.suggestions).length
  }),
  
  getTopicInsights: (state: ContextStore) => {
    const allTopics = state.contextItems.flatMap(item => item.metadata?.topics || []);
    const topicCounts = allTopics.reduce((counts, topic) => {
      counts[topic] = (counts[topic] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
    
    return Object.entries(topicCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([topic, count]) => ({ topic, count }));
  }
};

// Auto-cleanup expired cache entries
setInterval(() => {
  const state = contextStore.getState();
  if (Object.keys(state.cache.similarities).length > 100) {
    // Clear similarities cache if it gets too large
    contextStore.getState().clearCache('similarities');
  }
}, 5 * 60 * 1000); // Every 5 minutes

// Update most searched topics based on search history
contextStore.subscribe(
  (state) => state.searchHistory,
  (searchHistory) => {
    const topicCounts: Record<string, { count: number; lastSearched: Date }> = {};
    
    searchHistory.forEach(search => {
      const query = search.query.toLowerCase();
      // Simple topic extraction from queries
      const words = query.split(/\s+/).filter(word => word.length > 3);
      
      words.forEach(word => {
        if (!topicCounts[word]) {
          topicCounts[word] = { count: 0, lastSearched: search.timestamp };
        }
        topicCounts[word].count++;
        if (search.timestamp > topicCounts[word].lastSearched) {
          topicCounts[word].lastSearched = search.timestamp;
        }
      });
    });
    
    const mostSearchedTopics = Object.entries(topicCounts)
      .sort(([, a], [, b]) => b.count - a.count)
      .slice(0, 20)
      .map(([topic, data]) => ({
        topic,
        count: data.count,
        lastSearched: data.lastSearched
      }));
    
    contextStore.getState().updateAnalytics({ mostSearchedTopics });
  }
);