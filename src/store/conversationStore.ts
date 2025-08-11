import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Conversation, Message } from '../services/conversationService';

interface ConversationState {
  // Current state
  currentConversationId: string | null;
  conversations: Record<string, Conversation>;
  messages: Record<string, Message[]>;
  
  // UI state
  loading: boolean;
  sending: boolean;
  error: string | null;
  
  // Filters and search
  filters: {
    search: string;
    sortBy: 'updatedAt' | 'createdAt' | 'title' | 'messageCount';
    sortOrder: 'asc' | 'desc';
    topics: string[];
    dateRange?: {
      start: Date;
      end: Date;
    };
  };
  
  // Settings
  settings: {
    autoSave: boolean;
    maxConversations: number;
    messageRetention: number; // days
    enableNotifications: boolean;
    defaultModel: string;
    temperature: number;
    maxTokens: number;
  };
  
  // Statistics
  stats: {
    totalConversations: number;
    totalMessages: number;
    totalTokens: number;
    averageMessagesPerConversation: number;
    lastActivity?: Date;
  };
}

interface ConversationActions {
  // Conversation management
  setCurrentConversation: (id: string | null) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  removeConversation: (id: string) => void;
  setConversations: (conversations: Conversation[]) => void;
  
  // Message management
  addMessage: (conversationId: string, message: Message) => void;
  updateMessage: (conversationId: string, messageId: string, updates: Partial<Message>) => void;
  removeMessage: (conversationId: string, messageId: string) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  clearMessages: (conversationId: string) => void;
  
  // UI state management
  setLoading: (loading: boolean) => void;
  setSending: (sending: boolean) => void;
  setError: (error: string | null) => void;
  
  // Filters and search
  setFilters: (filters: Partial<ConversationState['filters']>) => void;
  clearFilters: () => void;
  
  // Settings
  updateSettings: (settings: Partial<ConversationState['settings']>) => void;
  resetSettings: () => void;
  
  // Statistics
  updateStats: (stats: Partial<ConversationState['stats']>) => void;
  recalculateStats: () => void;
  
  // Utility actions
  getConversation: (id: string) => Conversation | null;
  getMessages: (conversationId: string) => Message[];
  getFilteredConversations: () => Conversation[];
  exportConversation: (id: string) => any;
  importConversation: (data: any) => void;
  clearAll: () => void;
}

type ConversationStore = ConversationState & ConversationActions;

const defaultFilters: ConversationState['filters'] = {
  search: '',
  sortBy: 'updatedAt',
  sortOrder: 'desc',
  topics: []
};

const defaultSettings: ConversationState['settings'] = {
  autoSave: true,
  maxConversations: 1000,
  messageRetention: 365,
  enableNotifications: true,
  defaultModel: 'claude-3-sonnet-20240229',
  temperature: 0.7,
  maxTokens: 4000
};

const defaultStats: ConversationState['stats'] = {
  totalConversations: 0,
  totalMessages: 0,
  totalTokens: 0,
  averageMessagesPerConversation: 0
};

export const conversationStore = create<ConversationStore>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // Initial state
        currentConversationId: null,
        conversations: {},
        messages: {},
        loading: false,
        sending: false,
        error: null,
        filters: defaultFilters,
        settings: defaultSettings,
        stats: defaultStats,

        // Conversation management
        setCurrentConversation: (id) => set((state) => {
          state.currentConversationId = id;
          state.error = null;
        }),

        addConversation: (conversation) => set((state) => {
          state.conversations[conversation.id] = conversation;
          state.messages[conversation.id] = [];
          state.error = null;
          
          // Update stats
          state.stats.totalConversations = Object.keys(state.conversations).length;
          state.stats.lastActivity = new Date();
        }),

        updateConversation: (id, updates) => set((state) => {
          if (state.conversations[id]) {
            state.conversations[id] = {
              ...state.conversations[id],
              ...updates,
              updatedAt: new Date()
            };
            state.stats.lastActivity = new Date();
          }
        }),

        removeConversation: (id) => set((state) => {
          delete state.conversations[id];
          delete state.messages[id];
          
          if (state.currentConversationId === id) {
            state.currentConversationId = null;
          }
          
          // Update stats
          state.stats.totalConversations = Object.keys(state.conversations).length;
          const totalMessages = Object.values(state.messages).reduce(
            (total, msgs) => total + msgs.length, 0
          );
          state.stats.totalMessages = totalMessages;
          state.stats.averageMessagesPerConversation = 
            state.stats.totalConversations > 0 ? totalMessages / state.stats.totalConversations : 0;
        }),

        setConversations: (conversations) => set((state) => {
          state.conversations = {};
          conversations.forEach(conv => {
            state.conversations[conv.id] = conv;
            if (!state.messages[conv.id]) {
              state.messages[conv.id] = [];
            }
          });
          
          // Update stats
          state.stats.totalConversations = conversations.length;
        }),

        // Message management
        addMessage: (conversationId, message) => set((state) => {
          if (!state.messages[conversationId]) {
            state.messages[conversationId] = [];
          }
          
          state.messages[conversationId].push(message);
          
          // Update conversation message count
          if (state.conversations[conversationId]) {
            state.conversations[conversationId].messageCount = state.messages[conversationId].length;
            state.conversations[conversationId].updatedAt = new Date();
          }
          
          // Update stats
          const totalMessages = Object.values(state.messages).reduce(
            (total, msgs) => total + msgs.length, 0
          );
          state.stats.totalMessages = totalMessages;
          state.stats.totalTokens += message.metadata?.tokenCount || 0;
          state.stats.averageMessagesPerConversation = 
            state.stats.totalConversations > 0 ? totalMessages / state.stats.totalConversations : 0;
          state.stats.lastActivity = new Date();
        }),

        updateMessage: (conversationId, messageId, updates) => set((state) => {
          const messages = state.messages[conversationId];
          if (messages) {
            const messageIndex = messages.findIndex(msg => msg.id === messageId);
            if (messageIndex !== -1) {
              state.messages[conversationId][messageIndex] = {
                ...messages[messageIndex],
                ...updates
              };
            }
          }
        }),

        removeMessage: (conversationId, messageId) => set((state) => {
          const messages = state.messages[conversationId];
          if (messages) {
            const messageIndex = messages.findIndex(msg => msg.id === messageId);
            if (messageIndex !== -1) {
              const removedMessage = messages[messageIndex];
              state.messages[conversationId].splice(messageIndex, 1);
              
              // Update stats
              state.stats.totalMessages -= 1;
              state.stats.totalTokens -= removedMessage.metadata?.tokenCount || 0;
              
              // Update conversation message count
              if (state.conversations[conversationId]) {
                state.conversations[conversationId].messageCount = state.messages[conversationId].length;
              }
            }
          }
        }),

        setMessages: (conversationId, messages) => set((state) => {
          state.messages[conversationId] = messages;
          
          // Update conversation message count
          if (state.conversations[conversationId]) {
            state.conversations[conversationId].messageCount = messages.length;
          }
          
          // Recalculate stats
          get().recalculateStats();
        }),

        clearMessages: (conversationId) => set((state) => {
          if (state.messages[conversationId]) {
            const messageCount = state.messages[conversationId].length;
            const tokenCount = state.messages[conversationId].reduce(
              (total, msg) => total + (msg.metadata?.tokenCount || 0), 0
            );
            
            state.messages[conversationId] = [];
            
            // Update stats
            state.stats.totalMessages -= messageCount;
            state.stats.totalTokens -= tokenCount;
            
            // Update conversation
            if (state.conversations[conversationId]) {
              state.conversations[conversationId].messageCount = 0;
            }
          }
        }),

        // UI state management
        setLoading: (loading) => set((state) => {
          state.loading = loading;
        }),

        setSending: (sending) => set((state) => {
          state.sending = sending;
        }),

        setError: (error) => set((state) => {
          state.error = error;
        }),

        // Filters and search
        setFilters: (filters) => set((state) => {
          state.filters = { ...state.filters, ...filters };
        }),

        clearFilters: () => set((state) => {
          state.filters = defaultFilters;
        }),

        // Settings
        updateSettings: (settings) => set((state) => {
          state.settings = { ...state.settings, ...settings };
        }),

        resetSettings: () => set((state) => {
          state.settings = defaultSettings;
        }),

        // Statistics
        updateStats: (stats) => set((state) => {
          state.stats = { ...state.stats, ...stats };
        }),

        recalculateStats: () => set((state) => {
          const conversations = Object.values(state.conversations);
          const allMessages = Object.values(state.messages).flat();
          
          state.stats.totalConversations = conversations.length;
          state.stats.totalMessages = allMessages.length;
          state.stats.totalTokens = allMessages.reduce(
            (total, msg) => total + (msg.metadata?.tokenCount || 0), 0
          );
          state.stats.averageMessagesPerConversation = 
            conversations.length > 0 ? allMessages.length / conversations.length : 0;
        }),

        // Utility actions
        getConversation: (id) => {
          const state = get();
          return state.conversations[id] || null;
        },

        getMessages: (conversationId) => {
          const state = get();
          return state.messages[conversationId] || [];
        },

        getFilteredConversations: () => {
          const state = get();
          const { conversations, filters } = state;
          let filtered = Object.values(conversations);

          // Apply search filter
          if (filters.search) {
            const search = filters.search.toLowerCase();
            filtered = filtered.filter(conv => 
              conv.title.toLowerCase().includes(search) ||
              conv.metadata?.summary?.toLowerCase().includes(search)
            );
          }

          // Apply topic filter
          if (filters.topics.length > 0) {
            filtered = filtered.filter(conv =>
              conv.metadata?.topics?.some(topic => filters.topics.includes(topic))
            );
          }

          // Apply date range filter
          if (filters.dateRange) {
            filtered = filtered.filter(conv => {
              const convDate = new Date(conv.updatedAt);
              const start = filters.dateRange!.start;
              const end = filters.dateRange!.end;
              return (!start || convDate >= start) && (!end || convDate <= end);
            });
          }

          // Sort
          filtered.sort((a, b) => {
            const aValue = a[filters.sortBy];
            const bValue = b[filters.sortBy];
            
            let comparison = 0;
            if (aValue < bValue) comparison = -1;
            if (aValue > bValue) comparison = 1;
            
            return filters.sortOrder === 'asc' ? comparison : -comparison;
          });

          return filtered;
        },

        exportConversation: (id) => {
          const state = get();
          const conversation = state.conversations[id];
          const messages = state.messages[id] || [];
          
          if (!conversation) return null;
          
          return {
            conversation,
            messages,
            exportedAt: new Date().toISOString(),
            version: '1.0'
          };
        },

        importConversation: (data) => set((state) => {
          if (data.conversation && data.messages) {
            const conversation = {
              ...data.conversation,
              createdAt: new Date(data.conversation.createdAt),
              updatedAt: new Date(data.conversation.updatedAt)
            };
            
            const messages = data.messages.map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            }));
            
            state.conversations[conversation.id] = conversation;
            state.messages[conversation.id] = messages;
            
            // Recalculate stats
            get().recalculateStats();
          }
        }),

        clearAll: () => set((state) => {
          state.currentConversationId = null;
          state.conversations = {};
          state.messages = {};
          state.loading = false;
          state.sending = false;
          state.error = null;
          state.filters = defaultFilters;
          state.stats = defaultStats;
        })
      })),
      {
        name: 'conversation-store',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          conversations: state.conversations,
          messages: state.messages,
          settings: state.settings,
          filters: state.filters,
          currentConversationId: state.currentConversationId
        }),
        version: 1,
        migrate: (persistedState: any, version: number) => {
          // Handle migration if store structure changes
          if (version === 0) {
            // Migration logic for version 0 to 1
            return {
              ...persistedState,
              settings: { ...defaultSettings, ...persistedState.settings },
              stats: defaultStats
            };
          }
          return persistedState;
        }
      }
    )
  )
);

// Selectors for common use cases
export const conversationSelectors = {
  getCurrentConversation: (state: ConversationStore) => 
    state.currentConversationId ? state.conversations[state.currentConversationId] : null,
  
  getCurrentMessages: (state: ConversationStore) => 
    state.currentConversationId ? state.messages[state.currentConversationId] || [] : [],
  
  getRecentConversations: (state: ConversationStore, limit = 10) =>
    Object.values(state.conversations)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, limit),
  
  getConversationsByTopic: (state: ConversationStore, topic: string) =>
    Object.values(state.conversations)
      .filter(conv => conv.metadata?.topics?.includes(topic)),
  
  getActiveConversations: (state: ConversationStore, days = 7) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    return Object.values(state.conversations)
      .filter(conv => new Date(conv.updatedAt) > cutoff);
  },
  
  getConversationStats: (state: ConversationStore, conversationId: string) => {
    const messages = state.messages[conversationId] || [];
    const userMessages = messages.filter(msg => msg.role === 'user');
    const assistantMessages = messages.filter(msg => msg.role === 'assistant');
    const totalTokens = messages.reduce((sum, msg) => sum + (msg.metadata?.tokenCount || 0), 0);
    
    return {
      totalMessages: messages.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      totalTokens,
      averageTokensPerMessage: messages.length > 0 ? totalTokens / messages.length : 0
    };
  }
};

// Subscribe to changes for analytics
conversationStore.subscribe(
  (state) => state.stats,
  (stats) => {
    // Could dispatch analytics events here
    console.log('Conversation stats updated:', stats);
  }
);

// Cleanup old messages based on retention setting
conversationStore.subscribe(
  (state) => state.settings.messageRetention,
  (retentionDays) => {
    const state = conversationStore.getState();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);
    
    Object.entries(state.messages).forEach(([conversationId, messages]) => {
      const filteredMessages = messages.filter(msg => 
        new Date(msg.timestamp) > cutoff
      );
      
      if (filteredMessages.length !== messages.length) {
        conversationStore.getState().setMessages(conversationId, filteredMessages);
      }
    });
  }
);