import { api } from './api';
import { claudeService, ClaudeResponse } from './claudeService';

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    tokenCount?: number;
    processingTime?: number;
    artifacts?: Array<{
      id: string;
      type: string;
      title: string;
    }>;
    context?: {
      relevantMessages?: string[];
      similarConversations?: string[];
      topics?: string[];
    };
    usage?: {
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    };
  };
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  metadata?: {
    topics?: string[];
    summary?: string;
    lastActivity?: Date;
    model?: string;
    totalTokens?: number;
    estimatedCost?: number;
  };
}

export interface ConversationFilters {
  search?: string;
  topics?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'messageCount' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface ConversationStats {
  totalConversations: number;
  totalMessages: number;
  totalTokens: number;
  averageMessagesPerConversation: number;
  mostActiveTopics: Array<{
    topic: string;
    count: number;
  }>;
  conversationsThisWeek: number;
  conversationsThisMonth: number;
}

export interface SendMessageResponse {
  userMessage: Message;
  assistantMessage: Message;
  conversation: Conversation;
}

class ConversationService {
  private readonly baseUrl = '/api/conversations';

  // Conversation CRUD
  async getConversations(filters?: ConversationFilters): Promise<Conversation[]> {
    const response = await api.get<Conversation[]>(this.baseUrl, {
      params: {
        search: filters?.search,
        topics: filters?.topics,
        startDate: filters?.dateRange?.start?.toISOString(),
        endDate: filters?.dateRange?.end?.toISOString(),
        limit: filters?.limit,
        offset: filters?.offset,
        sortBy: filters?.sortBy || 'updatedAt',
        sortOrder: filters?.sortOrder || 'desc'
      }
    });

    return response.data.map(this.transformConversation);
  }

  async getConversation(id: string): Promise<Conversation> {
    const response = await api.get<Conversation>(`${this.baseUrl}/${id}`);
    return this.transformConversation(response.data);
  }

  async createConversation(data: {
    title?: string;
    metadata?: Conversation['metadata'];
  }): Promise<Conversation> {
    const response = await api.post<Conversation>(this.baseUrl, {
      title: data.title || 'Nueva conversación',
      metadata: {
        topics: [],
        summary: '',
        lastActivity: new Date(),
        totalTokens: 0,
        estimatedCost: 0,
        ...data.metadata
      }
    });

    return this.transformConversation(response.data);
  }

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const response = await api.patch<Conversation>(`${this.baseUrl}/${id}`, updates);
    return this.transformConversation(response.data);
  }

  async deleteConversation(id: string): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}`);
  }

  async duplicateConversation(id: string, newTitle?: string): Promise<Conversation> {
    const response = await api.post<Conversation>(`${this.baseUrl}/${id}/duplicate`, {
      title: newTitle
    });
    return this.transformConversation(response.data);
  }

  // Message operations
  async getMessages(conversationId: string, filters?: {
    limit?: number;
    offset?: number;
    before?: Date;
    after?: Date;
  }): Promise<Message[]> {
    const response = await api.get<Message[]>(`${this.baseUrl}/${conversationId}/messages`, {
      params: {
        limit: filters?.limit,
        offset: filters?.offset,
        before: filters?.before?.toISOString(),
        after: filters?.after?.toISOString()
      }
    });

    return response.data.map(this.transformMessage);
  }

  async getMessage(conversationId: string, messageId: string): Promise<Message> {
    const response = await api.get<Message>(`${this.baseUrl}/${conversationId}/messages/${messageId}`);
    return this.transformMessage(response.data);
  }

  async saveMessage(conversationId: string, message: Omit<Message, 'conversationId'>): Promise<Message> {
    const response = await api.post<Message>(`${this.baseUrl}/${conversationId}/messages`, {
      ...message,
      conversationId
    });

    return this.transformMessage(response.data);
  }

  async updateMessage(conversationId: string, messageId: string, updates: Partial<Message>): Promise<Message> {
    const response = await api.patch<Message>(
      `${this.baseUrl}/${conversationId}/messages/${messageId}`,
      updates
    );
    return this.transformMessage(response.data);
  }

  async deleteMessage(conversationId: string, messageId: string): Promise<void> {
    await api.delete(`${this.baseUrl}/${conversationId}/messages/${messageId}`);
  }

  // Send message with Claude integration
  async sendMessage(conversationId: string, content: string, options?: {
    systemPrompt?: string;
    temperature?: number;
    maxTokens?: number;
    model?: string;
    includeContext?: boolean;
  }): Promise<SendMessageResponse> {
    // Get conversation and recent messages for context
    const [conversation, recentMessages] = await Promise.all([
      this.getConversation(conversationId),
      this.getMessages(conversationId, { limit: 20 })
    ]);

    // Create user message
    const userMessage: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      conversationId,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
      metadata: {
        tokenCount: claudeService.estimateTokens(content)
      }
    };

    // Save user message
    const savedUserMessage = await this.saveMessage(conversationId, userMessage);

    try {
      // Send to Claude
      const claudeResponse = await claudeService.sendMessage({
        message: content,
        conversationId,
        messageHistory: claudeService.formatMessageHistory(recentMessages),
        systemPrompt: options?.systemPrompt,
        temperature: options?.temperature,
        maxTokens: options?.maxTokens,
        model: options?.model,
        context: {
          includeRelevant: options?.includeContext ?? true,
          maxContextLength: 4000,
          searchSimilar: true
        }
      });

      // Create assistant message
      const assistantMessage: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        conversationId,
        role: 'assistant',
        content: claudeResponse.content,
        timestamp: new Date(),
        metadata: {
          tokenCount: claudeResponse.tokenCount,
          processingTime: claudeResponse.processingTime,
          artifacts: claudeResponse.artifacts?.map(a => ({
            id: a.id,
            type: a.type,
            title: a.title
          })),
          context: claudeResponse.context,
          usage: claudeResponse.usage
        }
      };

      // Save assistant message
      const savedAssistantMessage = await this.saveMessage(conversationId, assistantMessage);

      // Update conversation metadata
      const updatedConversation = await this.updateConversationMetadata(
        conversationId,
        claudeResponse,
        content
      );

      return {
        userMessage: savedUserMessage,
        assistantMessage: savedAssistantMessage,
        conversation: updatedConversation
      };

    } catch (error) {
      // On error, we might want to mark the user message or handle it differently
      console.error('Failed to get Claude response:', error);
      throw error;
    }
  }

  // Stream message with Claude integration
  async sendMessageStream(
    conversationId: string,
    content: string,
    onChunk: (chunk: string) => void,
    options?: {
      systemPrompt?: string;
      temperature?: number;
      maxTokens?: number;
      model?: string;
      includeContext?: boolean;
    }
  ): Promise<SendMessageResponse> {
    const [conversation, recentMessages] = await Promise.all([
      this.getConversation(conversationId),
      this.getMessages(conversationId, { limit: 20 })
    ]);

    // Create and save user message
    const userMessage = await this.saveMessage(conversationId, {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
      metadata: {
        tokenCount: claudeService.estimateTokens(content)
      }
    } as Message);

    try {
      // Start streaming response from Claude
      const { stream, response } = await claudeService.sendMessageStream({
        message: content,
        conversationId,
        messageHistory: claudeService.formatMessageHistory(recentMessages),
        systemPrompt: options?.systemPrompt,
        temperature: options?.temperature,
        maxTokens: options?.maxTokens,
        model: options?.model,
        context: {
          includeRelevant: options?.includeContext ?? true,
          maxContextLength: 4000,
          searchSimilar: true
        }
      });

      // Process stream chunks
      const reader = stream.getReader();
      let accumulatedContent = '';

      const processStream = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            
            if (done) break;
            
            if (value.type === 'content_block_delta' && value.delta?.text) {
              accumulatedContent += value.delta.text;
              onChunk(value.delta.text);
            }
          }
        } finally {
          reader.releaseLock();
        }
      };

      // Start processing stream
      processStream();

      // Wait for complete response
      const claudeResponse = await response;

      // Create and save assistant message
      const assistantMessage = await this.saveMessage(conversationId, {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        role: 'assistant',
        content: claudeResponse.content,
        timestamp: new Date(),
        metadata: {
          tokenCount: claudeResponse.tokenCount,
          processingTime: claudeResponse.processingTime,
          artifacts: claudeResponse.artifacts?.map(a => ({
            id: a.id,
            type: a.type,
            title: a.title
          })),
          context: claudeResponse.context,
          usage: claudeResponse.usage
        }
      } as Message);

      // Update conversation metadata
      const updatedConversation = await this.updateConversationMetadata(
        conversationId,
        claudeResponse,
        content
      );

      return {
        userMessage,
        assistantMessage,
        conversation: updatedConversation
      };

    } catch (error) {
      console.error('Failed to stream Claude response:', error);
      throw error;
    }
  }

  // Conversation analysis
  async generateSummary(conversationId: string): Promise<string> {
    const response = await api.post<{ summary: string }>(`${this.baseUrl}/${conversationId}/summary`);
    return response.data.summary;
  }

  async extractTopics(conversationId: string): Promise<string[]> {
    const response = await api.post<{ topics: string[] }>(`${this.baseUrl}/${conversationId}/topics`);
    return response.data.topics;
  }

  async getStats(timeframe?: 'day' | 'week' | 'month' | 'year'): Promise<ConversationStats> {
    const response = await api.get<ConversationStats>(`${this.baseUrl}/stats`, {
      params: { timeframe }
    });
    return response.data;
  }

  // Export/Import
  async exportConversation(id: string, format: 'json' | 'markdown' | 'pdf' = 'json'): Promise<Blob> {
    const response = await api.get(`${this.baseUrl}/${id}/export`, {
      params: { format },
      headers: {
        'Accept': format === 'json' ? 'application/json' : 
                 format === 'markdown' ? 'text/markdown' : 'application/pdf'
      }
    });

    return new Blob([JSON.stringify(response.data)], {
      type: format === 'json' ? 'application/json' : 
            format === 'markdown' ? 'text/markdown' : 'application/pdf'
    });
  }

  async importConversation(file: File): Promise<Conversation> {
    const response = await api.upload<Conversation>(`${this.baseUrl}/import`, file);
    return this.transformConversation(response.data);
  }

  // Search and filtering
  async searchMessages(query: string, filters?: {
    conversationIds?: string[];
    roles?: Message['role'][];
    dateRange?: { start: Date; end: Date };
    limit?: number;
  }): Promise<Message[]> {
    const response = await api.get<Message[]>(`${this.baseUrl}/search/messages`, {
      params: {
        q: query,
        conversationIds: filters?.conversationIds,
        roles: filters?.roles,
        startDate: filters?.dateRange?.start?.toISOString(),
        endDate: filters?.dateRange?.end?.toISOString(),
        limit: filters?.limit
      }
    });

    return response.data.map(this.transformMessage);
  }

  async getRecentMessages(limit: number = 10): Promise<Message[]> {
    const response = await api.get<Message[]>(`${this.baseUrl}/recent-messages`, {
      params: { limit }
    });

    return response.data.map(this.transformMessage);
  }

  // Private helper methods
  private async updateConversationMetadata(
    conversationId: string,
    claudeResponse: ClaudeResponse,
    userMessage: string
  ): Promise<Conversation> {
    const conversation = await this.getConversation(conversationId);
    
    // Extract topics if this is early in the conversation
    let topics = conversation.metadata?.topics || [];
    if (conversation.messageCount <= 4) {
      try {
        const extractedTopics = await claudeService.extractTopics(
          userMessage + ' ' + claudeResponse.content
        );
        topics = [...new Set([...topics, ...extractedTopics])].slice(0, 10);
      } catch (error) {
        console.warn('Failed to extract topics:', error);
      }
    }

    // Update title if it's still default
    if (conversation.title === 'Nueva conversación' && conversation.messageCount <= 2) {
      try {
        const newTitle = await claudeService.generateTitle(conversationId, userMessage);
        conversation.title = newTitle;
      } catch (error) {
        console.warn('Failed to generate title:', error);
      }
    }

    // Calculate updated metadata
    const currentTokens = conversation.metadata?.totalTokens || 0;
    const newTokens = (claudeResponse.usage?.totalTokens || claudeResponse.tokenCount || 0);
    const totalTokens = currentTokens + newTokens;

    const updatedMetadata = {
      ...conversation.metadata,
      topics,
      lastActivity: new Date(),
      totalTokens,
      estimatedCost: this.calculateCost(totalTokens),
      model: claudeResponse.model
    };

    return await this.updateConversation(conversationId, {
      title: conversation.title,
      metadata: updatedMetadata
    });
  }

  private calculateCost(totalTokens: number): number {
    // Rough cost estimation - adjust based on actual pricing
    const costPerToken = 0.000003; // $3 per million tokens (approximate)
    return totalTokens * costPerToken;
  }

  private transformConversation(data: any): Conversation {
    return {
      ...data,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
      metadata: {
        ...data.metadata,
        lastActivity: data.metadata?.lastActivity ? new Date(data.metadata.lastActivity) : undefined
      }
    };
  }

  private transformMessage(data: any): Message {
    return {
      ...data,
      timestamp: new Date(data.timestamp)
    };
  }
}

export const conversationService = new ConversationService();