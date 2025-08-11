import { api } from './api';

export interface ClaudeMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
  metadata?: {
    tokenCount?: number;
    processingTime?: number;
  };
}

export interface ClaudeArtifact {
  id: string;
  type: 'code' | 'html' | 'react' | 'markdown' | 'svg' | 'mermaid';
  title: string;
  content: string;
  language?: string;
  description?: string;
}

export interface ClaudeResponse {
  content: string;
  tokenCount?: number;
  processingTime?: number;
  artifacts?: ClaudeArtifact[];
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
  model?: string;
  finishReason?: 'stop' | 'max_tokens' | 'tool_use' | 'error';
}

export interface ClaudeStreamChunk {
  type: 'content_block_start' | 'content_block_delta' | 'content_block_stop' | 'message_delta' | 'message_stop';
  delta?: {
    type: 'text';
    text: string;
  };
  content_block?: {
    type: 'text';
    text: string;
  };
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

export interface SendMessageRequest {
  message: string;
  conversationId?: string;
  messageHistory?: ClaudeMessage[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
  stream?: boolean;
  signal?: AbortSignal;
  context?: {
    includeRelevant?: boolean;
    maxContextLength?: number;
    searchSimilar?: boolean;
  };
}

export interface ClaudeStreamResponse {
  stream: ReadableStream<ClaudeStreamChunk>;
  response: Promise<ClaudeResponse>;
}

class ClaudeService {
  private readonly baseUrl = '/api/claude';

  async sendMessage(request: SendMessageRequest): Promise<ClaudeResponse> {
    const {
      message,
      conversationId,
      messageHistory = [],
      systemPrompt,
      temperature = 0.7,
      maxTokens = 4000,
      model = 'claude-3-sonnet-20240229',
      stream = false,
      signal,
      context
    } = request;

    if (stream) {
      throw new Error('Use sendMessageStream for streaming responses');
    }

    const payload = {
      message,
      conversationId,
      messageHistory: messageHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      systemPrompt,
      temperature,
      maxTokens,
      model,
      context
    };

    const response = await api.post<ClaudeResponse>(
      `${this.baseUrl}/message`,
      payload,
      { signal }
    );

    return response.data;
  }

  async sendMessageStream(request: SendMessageRequest): Promise<ClaudeStreamResponse> {
    const {
      message,
      conversationId,
      messageHistory = [],
      systemPrompt,
      temperature = 0.7,
      maxTokens = 4000,
      model = 'claude-3-sonnet-20240229',
      signal,
      context
    } = request;

    const payload = {
      message,
      conversationId,
      messageHistory: messageHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      systemPrompt,
      temperature,
      maxTokens,
      model,
      stream: true,
      context
    };

    let fullContent = '';
    let artifacts: ClaudeArtifact[] = [];
    let usage: ClaudeResponse['usage'];
    let finishReason: ClaudeResponse['finishReason'];

    const stream = new ReadableStream<ClaudeStreamChunk>({
      async start(controller) {
        try {
          await api.stream(
            `${this.baseUrl}/message`,
            {
              method: 'POST',
              body: JSON.stringify(payload),
              signal
            },
            (chunk) => {
              const lines = chunk.split('\n').filter(line => line.trim());
              
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  
                  if (data === '[DONE]') {
                    controller.close();
                    return;
                  }

                  try {
                    const parsed: ClaudeStreamChunk = JSON.parse(data);
                    
                    // Accumulate content
                    if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                      fullContent += parsed.delta.text;
                    }
                    
                    // Handle usage info
                    if (parsed.usage) {
                      usage = {
                        inputTokens: parsed.usage.input_tokens,
                        outputTokens: parsed.usage.output_tokens,
                        totalTokens: parsed.usage.input_tokens + parsed.usage.output_tokens
                      };
                    }

                    controller.enqueue(parsed);
                  } catch (error) {
                    console.warn('Failed to parse SSE chunk:', error);
                  }
                }
              }
            }
          );
        } catch (error) {
          controller.error(error);
        }
      }
    });

    const response = new Promise<ClaudeResponse>((resolve, reject) => {
      const reader = stream.getReader();
      
      const processStream = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            
            if (done) {
              // Extract artifacts from final content if any
              artifacts = this.extractArtifacts(fullContent);
              
              resolve({
                content: fullContent,
                artifacts,
                usage,
                finishReason: finishReason || 'stop',
                tokenCount: usage?.totalTokens,
                processingTime: Date.now() // This would be calculated properly on backend
              });
              break;
            }

            if (value.type === 'message_stop') {
              finishReason = 'stop';
            }
          }
        } catch (error) {
          reject(error);
        } finally {
          reader.releaseLock();
        }
      };

      processStream();
    });

    return { stream, response };
  }

  async generateTitle(conversationId: string, firstMessage: string): Promise<string> {
    const response = await api.post<{ title: string }>(
      `${this.baseUrl}/generate-title`,
      {
        conversationId,
        firstMessage
      }
    );

    return response.data.title;
  }

  async summarizeConversation(conversationId: string): Promise<string> {
    const response = await api.post<{ summary: string }>(
      `${this.baseUrl}/summarize`,
      { conversationId }
    );

    return response.data.summary;
  }

  async extractTopics(content: string): Promise<string[]> {
    const response = await api.post<{ topics: string[] }>(
      `${this.baseUrl}/extract-topics`,
      { content }
    );

    return response.data.topics;
  }

  async validateCode(code: string, language: string): Promise<{
    valid: boolean;
    errors: Array<{
      line: number;
      message: string;
      severity: 'error' | 'warning';
    }>;
    suggestions: string[];
  }> {
    const response = await api.post(
      `${this.baseUrl}/validate-code`,
      { code, language }
    );

    return response.data;
  }

  async improveCode(code: string, language: string, instructions?: string): Promise<{
    improvedCode: string;
    explanation: string;
    changes: Array<{
      type: 'addition' | 'deletion' | 'modification';
      line: number;
      description: string;
    }>;
  }> {
    const response = await api.post(
      `${this.baseUrl}/improve-code`,
      { code, language, instructions }
    );

    return response.data;
  }

  async explainCode(code: string, language: string): Promise<{
    explanation: string;
    breakdown: Array<{
      section: string;
      explanation: string;
      importance: 'low' | 'medium' | 'high';
    }>;
  }> {
    const response = await api.post(
      `${this.baseUrl}/explain-code`,
      { code, language }
    );

    return response.data;
  }

  async getModels(): Promise<Array<{
    id: string;
    name: string;
    description: string;
    contextLength: number;
    capabilities: string[];
  }>> {
    const response = await api.get(`${this.baseUrl}/models`);
    return response.data;
  }

  async getUsage(timeframe: 'day' | 'week' | 'month' = 'day'): Promise<{
    totalTokens: number;
    inputTokens: number;
    outputTokens: number;
    requestCount: number;
    cost: number;
    period: {
      start: string;
      end: string;
    };
  }> {
    const response = await api.get(`${this.baseUrl}/usage`, {
      params: { timeframe }
    });

    return response.data;
  }

  // Utility methods
  private extractArtifacts(content: string): ClaudeArtifact[] {
    const artifacts: ClaudeArtifact[] = [];
    
    // Look for artifact markers in the content
    const artifactRegex = /<artifact\s+type="([^"]+)"\s+title="([^"]+)"(?:\s+language="([^"]+)")?>([\s\S]*?)<\/artifact>/g;
    let match;

    while ((match = artifactRegex.exec(content)) !== null) {
      const [, type, title, language, artifactContent] = match;
      
      artifacts.push({
        id: `artifact_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: type as ClaudeArtifact['type'],
        title,
        content: artifactContent.trim(),
        language,
        description: `${type} artifact: ${title}`
      });
    }

    return artifacts;
  }

  estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  formatMessageHistory(messages: ClaudeMessage[]): ClaudeMessage[] {
    return messages.map(msg => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp
    }));
  }

  buildSystemPrompt(conversationContext?: {
    topics?: string[];
    artifacts?: ClaudeArtifact[];
    userPreferences?: Record<string, any>;
  }): string {
    let prompt = `You are Claude, an AI assistant created by Anthropic. You are helpful, harmless, and honest.`;

    if (conversationContext?.topics?.length) {
      prompt += `\n\nThis conversation has covered these topics: ${conversationContext.topics.join(', ')}.`;
    }

    if (conversationContext?.artifacts?.length) {
      prompt += `\n\nPrevious artifacts in this conversation: ${conversationContext.artifacts.map(a => `${a.type} (${a.title})`).join(', ')}.`;
    }

    if (conversationContext?.userPreferences) {
      const prefs = conversationContext.userPreferences;
      if (prefs.codeStyle) {
        prompt += `\n\nUser prefers ${prefs.codeStyle} coding style.`;
      }
      if (prefs.language) {
        prompt += `\n\nRespond in ${prefs.language}.`;
      }
      if (prefs.expertise) {
        prompt += `\n\nUser expertise level: ${prefs.expertise}.`;
      }
    }

    prompt += `\n\nWhen creating code, HTML, or other artifacts, wrap them in <artifact type="..." title="...">content</artifact> tags.`;

    return prompt;
  }
}

export const claudeService = new ClaudeService();