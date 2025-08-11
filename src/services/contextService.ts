import { api } from './api';

export interface ContextSearchResult {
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

export interface ConversationContextResult {
  conversationId: string;
  title: string;
  summary: string;
  score: number;
  lastActivity: Date;
  messageCount: number;
  topics: string[];
  relevantMessages: ContextSearchResult[];
}

export interface ContextItem {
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

export interface SearchOptions {
  limit?: number;
  includeContent?: boolean;
  searchType?: 'semantic' | 'keyword' | 'hybrid';
  timeRange?: {
    start?: Date;
    end?: Date;
  };
  filters?: {
    conversationIds?: string[];
    types?: ContextSearchResult['type'][];
    minScore?: number;
  };
  signal?: AbortSignal;
}

export interface BuildContextOptions {
  maxContextLength?: number;
  includeArtifacts?: boolean;
  includeSimilarConversations?: boolean;
  timeWeighting?: boolean;
  signal?: AbortSignal;
}

class ContextService {
  private readonly baseUrl = '/api/context';

  // Global search operations
  async searchSimilarConversations(
    query: string, 
    options: SearchOptions = {}
  ): Promise<ConversationContextResult[]> {
    const {
      limit = 10,
      searchType = 'hybrid',
      timeRange,
      filters,
      signal
    } = options;

    const response = await api.post<ConversationContextResult[]>(
      `${this.baseUrl}/search/conversations`,
      {
        query,
        searchType,
        limit,
        timeRange: timeRange ? {
          start: timeRange.start?.toISOString(),
          end: timeRange.end?.toISOString()
        } : undefined,
        filters
      },
      { signal }
    );

    return response.data.map(this.transformConversationResult);
  }

  async searchWithinConversation(
    conversationId: string,
    query: string,
    options: SearchOptions = {}
  ): Promise<ContextSearchResult[]> {
    const {
      limit = 20,
      searchType = 'hybrid',
      includeContent = true,
      signal
    } = options;

    const response = await api.post<ContextSearchResult[]>(
      `${this.baseUrl}/search/messages`,
      {
        conversationId,
        query,
        searchType,
        limit,
        includeContent
      },
      { signal }
    );

    return response.data.map(this.transformSearchResult);
  }

  async searchGlobal(
    query: string,
    options: SearchOptions = {}
  ): Promise<ContextSearchResult[]> {
    const {
      limit = 50,
      searchType = 'hybrid',
      timeRange,
      filters,
      signal
    } = options;

    const response = await api.post<ContextSearchResult[]>(
      `${this.baseUrl}/search/global`,
      {
        query,
        searchType,
        limit,
        timeRange: timeRange ? {
          start: timeRange.start?.toISOString(),
          end: timeRange.end?.toISOString()
        } : undefined,
        filters
      },
      { signal }
    );

    return response.data.map(this.transformSearchResult);
  }

  async searchByTopic(
    topic: string,
    options: SearchOptions = {}
  ): Promise<ContextSearchResult[]> {
    const {
      limit = 30,
      timeRange,
      filters,
      signal
    } = options;

    const response = await api.post<ContextSearchResult[]>(
      `${this.baseUrl}/search/topics`,
      {
        topic,
        limit,
        timeRange: timeRange ? {
          start: timeRange.start?.toISOString(),
          end: timeRange.end?.toISOString()
        } : undefined,
        filters
      },
      { signal }
    );

    return response.data.map(this.transformSearchResult);
  }

  // Semantic operations
  async findSimilarMessages(
    messageContent: string,
    options: SearchOptions = {}
  ): Promise<ContextSearchResult[]> {
    const {
      limit = 10,
      filters,
      signal
    } = options;

    const response = await api.post<ContextSearchResult[]>(
      `${this.baseUrl}/semantic/similar-messages`,
      {
        content: messageContent,
        limit,
        filters
      },
      { signal }
    );

    return response.data.map(this.transformSearchResult);
  }

  async findRelatedTopics(topic: string, options?: { signal?: AbortSignal }): Promise<string[]> {
    const response = await api.post<{ topics: string[] }>(
      `${this.baseUrl}/semantic/related-topics`,
      { topic },
      { signal: options?.signal }
    );

    return response.data.topics;
  }

  async getSuggestedQueries(
    partialQuery: string,
    options?: { signal?: AbortSignal }
  ): Promise<string[]> {
    const response = await api.post<{ suggestions: string[] }>(
      `${this.baseUrl}/suggestions`,
      { query: partialQuery },
      { signal: options?.signal }
    );

    return response.data.suggestions;
  }

  // Context building operations
  async getConversationContext(
    conversationId: string,
    messageId?: string,
    options?: { signal?: AbortSignal }
  ): Promise<ContextItem[]> {
    const response = await api.get<ContextItem[]>(
      `${this.baseUrl}/conversation/${conversationId}`,
      {
        params: { messageId },
        signal: options?.signal
      }
    );

    return response.data.map(this.transformContextItem);
  }

  async buildMessageContext(
    conversationId: string,
    newMessage: string,
    options: BuildContextOptions = {}
  ): Promise<ContextItem[]> {
    const {
      maxContextLength = 4000,
      includeArtifacts = true,
      includeSimilarConversations = true,
      timeWeighting = true,
      signal
    } = options;

    const response = await api.post<ContextItem[]>(
      `${this.baseUrl}/build`,
      {
        conversationId,
        message: newMessage,
        maxContextLength,
        includeArtifacts,
        includeSimilarConversations,
        timeWeighting
      },
      { signal }
    );

    return response.data.map(this.transformContextItem);
  }

  async getRelevatContext(
    conversationId: string,
    currentMessage: string,
    options: BuildContextOptions = {}
  ): Promise<{
    contextItems: ContextItem[];
    summary: string;
    relevantTopics: string[];
    totalScore: number;
  }> {
    const {
      maxContextLength = 4000,
      includeArtifacts = true,
      includeSimilarConversations = true,
      signal
    } = options;

    const response = await api.post(
      `${this.baseUrl}/relevant`,
      {
        conversationId,
        message: currentMessage,
        maxContextLength,
        includeArtifacts,
        includeSimilarConversations
      },
      { signal }
    );

    return {
      ...response.data,
      contextItems: response.data.contextItems.map(this.transformContextItem)
    };
  }

  // Analytics and insights
  async getTopicTrends(timeframe: 'day' | 'week' | 'month' = 'week'): Promise<Array<{
    topic: string;
    count: number;
    trend: 'up' | 'down' | 'stable';
    conversations: string[];
  }>> {
    const response = await api.get(`${this.baseUrl}/analytics/topic-trends`, {
      params: { timeframe }
    });

    return response.data;
  }

  async getConversationInsights(conversationId: string): Promise<{
    topics: string[];
    keyMoments: Array<{
      messageId: string;
      summary: string;
      importance: number;
    }>;
    relatedConversations: string[];
    artifacts: Array<{
      id: string;
      type: string;
      title: string;
      relevance: number;
    }>;
  }> {
    const response = await api.get(`${this.baseUrl}/insights/${conversationId}`);
    return response.data;
  }

  async getGlobalInsights(): Promise<{
    totalConversations: number;
    totalMessages: number;
    mostDiscussedTopics: Array<{
      topic: string;
      count: number;
      recentActivity: Date;
    }>;
    conversationClusters: Array<{
      id: string;
      topic: string;
      conversationIds: string[];
      averageScore: number;
    }>;
    searchPatterns: Array<{
      query: string;
      frequency: number;
      successRate: number;
    }>;
  }> {
    const response = await api.get(`${this.baseUrl}/insights/global`);
    
    return {
      ...response.data,
      mostDiscussedTopics: response.data.mostDiscussedTopics.map((topic: any) => ({
        ...topic,
        recentActivity: new Date(topic.recentActivity)
      }))
    };
  }

  // Context optimization
  async optimizeContextForQuery(
    query: string,
    contextItems: ContextItem[],
    maxLength: number
  ): Promise<{
    optimizedItems: ContextItem[];
    score: number;
    explanation: string;
  }> {
    const response = await api.post(`${this.baseUrl}/optimize`, {
      query,
      contextItems,
      maxLength
    });

    return {
      ...response.data,
      optimizedItems: response.data.optimizedItems.map(this.transformContextItem)
    };
  }

  async rankContextRelevance(
    query: string,
    contextItems: ContextItem[]
  ): Promise<Array<ContextItem & { rankedScore: number; explanation: string }>> {
    const response = await api.post(`${this.baseUrl}/rank`, {
      query,
      contextItems
    });

    return response.data.map((item: any) => ({
      ...this.transformContextItem(item),
      rankedScore: item.rankedScore,
      explanation: item.explanation
    }));
  }

  // Embeddings and vector operations
  async generateEmbedding(text: string): Promise<number[]> {
    const response = await api.post<{ embedding: number[] }>(
      `${this.baseUrl}/embeddings/generate`,
      { text }
    );

    return response.data.embedding;
  }

  async findSimilarByEmbedding(
    embedding: number[],
    options: {
      limit?: number;
      threshold?: number;
      filters?: SearchOptions['filters'];
    } = {}
  ): Promise<ContextSearchResult[]> {
    const response = await api.post<ContextSearchResult[]>(
      `${this.baseUrl}/embeddings/similar`,
      {
        embedding,
        limit: options.limit || 10,
        threshold: options.threshold || 0.7,
        filters: options.filters
      }
    );

    return response.data.map(this.transformSearchResult);
  }

  // Cache management
  async clearCache(type?: 'embeddings' | 'search' | 'context'): Promise<void> {
    await api.delete(`${this.baseUrl}/cache`, {
      params: { type }
    });
  }

  async getCacheStats(): Promise<{
    size: number;
    hitRate: number;
    entries: number;
    lastCleared: Date;
  }> {
    const response = await api.get(`${this.baseUrl}/cache/stats`);
    
    return {
      ...response.data,
      lastCleared: new Date(response.data.lastCleared)
    };
  }

  // Export/Import context data
  async exportContextData(conversationId: string): Promise<{
    conversation: any;
    messages: any[];
    contextItems: ContextItem[];
    embeddings: Array<{
      messageId: string;
      embedding: number[];
    }>;
  }> {
    const response = await api.get(`${this.baseUrl}/export/${conversationId}`);
    
    return {
      ...response.data,
      contextItems: response.data.contextItems.map(this.transformContextItem)
    };
  }

  async importContextData(data: any): Promise<void> {
    await api.post(`${this.baseUrl}/import`, data);
  }

  // Private transformation methods
  private transformSearchResult(data: any): ContextSearchResult {
    return {
      ...data,
      timestamp: new Date(data.timestamp)
    };
  }

  private transformConversationResult(data: any): ConversationContextResult {
    return {
      ...data,
      lastActivity: new Date(data.lastActivity),
      relevantMessages: data.relevantMessages?.map(this.transformSearchResult) || []
    };
  }

  private transformContextItem(data: any): ContextItem {
    return {
      ...data,
      timestamp: new Date(data.timestamp)
    };
  }

  // Utility methods
  estimateContextLength(items: ContextItem[]): number {
    return items.reduce((total, item) => total + item.content.length, 0);
  }

  filterContextByRelevance(items: ContextItem[], minScore: number = 0.5): ContextItem[] {
    return items.filter(item => item.relevanceScore >= minScore);
  }

  sortContextByRelevance(items: ContextItem[]): ContextItem[] {
    return [...items].sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  groupContextByConversation(items: ContextItem[]): Record<string, ContextItem[]> {
    return items.reduce((groups, item) => {
      const key = item.conversationId;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
      return groups;
    }, {} as Record<string, ContextItem[]>);
  }

  extractTopicsFromContext(items: ContextItem[]): string[] {
    const topics = new Set<string>();
    
    items.forEach(item => {
      item.metadata?.topics?.forEach(topic => topics.add(topic));
    });
    
    return Array.from(topics);
  }

  generateContextSummary(items: ContextItem[], maxLength: number = 500): string {
    const sortedItems = this.sortContextByRelevance(items);
    let summary = '';
    let length = 0;
    
    for (const item of sortedItems) {
      const snippet = item.content.slice(0, 100) + '...';
      if (length + snippet.length > maxLength) break;
      
      summary += snippet + ' ';
      length += snippet.length;
    }
    
    return summary.trim();
  }
}

export const contextService = new ContextService();