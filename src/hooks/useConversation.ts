import { useState, useEffect, useCallback, useRef } from 'react';
import { conversationService } from '../services/conversationService';
import { claudeService } from '../services/claudeService';

export interface Message {
  id: string;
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
  };
}

interface UseConversationOptions {
  autoSave?: boolean;
  enableContext?: boolean;
  maxMessages?: number;
}

interface UseConversationReturn {
  // State
  conversation: Conversation | null;
  messages: Message[];
  loading: boolean;
  sending: boolean;
  error: string | null;
  
  // Actions
  sendMessage: (content: string) => Promise<Message | null>;
  loadConversation: (conversationId: string) => Promise<void>;
  createNewConversation: () => Promise<string>;
  updateConversationTitle: (title: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  clearConversation: () => void;
  
  // Utilities
  getMessageHistory: (limit?: number) => Message[];
  exportConversation: () => string;
  getConversationSummary: () => Promise<string>;
}

export function useConversation(
  initialConversationId?: string,
  options: UseConversationOptions = {}
): UseConversationReturn {
  const {
    autoSave = true,
    enableContext = true,
    maxMessages = 1000
  } = options;

  // State
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs
  const abortControllerRef = useRef<AbortController | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load conversation on mount or when ID changes
  useEffect(() => {
    if (initialConversationId) {
      loadConversation(initialConversationId);
    }
  }, [initialConversationId]);

  // Auto-save conversation
  useEffect(() => {
    if (autoSave && conversation && messages.length > 0) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      
      saveTimeoutRef.current = setTimeout(() => {
        saveConversationState();
      }, 2000); // Debounce saves
    }

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [conversation, messages, autoSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const saveConversationState = async () => {
    if (!conversation) return;

    try {
      await conversationService.updateConversation(conversation.id, {
        title: conversation.title,
        updatedAt: new Date(),
        messageCount: messages.length,
        metadata: {
          ...conversation.metadata,
          lastActivity: new Date()
        }
      });
    } catch (err) {
      console.error('Failed to save conversation:', err);
    }
  };

  const loadConversation = useCallback(async (conversationId: string) => {
    setLoading(true);
    setError(null);

    try {
      const [convData, messagesData] = await Promise.all([
        conversationService.getConversation(conversationId),
        conversationService.getMessages(conversationId)
      ]);

      setConversation(convData);
      setMessages(messagesData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load conversation';
      setError(errorMessage);
      console.error('Error loading conversation:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createNewConversation = useCallback(async (): Promise<string> => {
    setLoading(true);
    setError(null);

    try {
      const newConversation = await conversationService.createConversation({
        title: 'Nueva conversación',
        metadata: {
          topics: [],
          summary: ''
        }
      });

      setConversation(newConversation);
      setMessages([]);
      
      return newConversation.id;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create conversation';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const sendMessage = useCallback(async (content: string): Promise<Message | null> => {
    if (!conversation || sending || !content.trim()) {
      return null;
    }

    setSending(true);
    setError(null);

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // Create user message
      const userMessage: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        role: 'user',
        content: content.trim(),
        timestamp: new Date(),
        metadata: {
          tokenCount: Math.ceil(content.length / 4) // Rough token estimate
        }
      };

      // Add user message to state immediately
      setMessages(prev => [...prev, userMessage]);

      // Save user message
      if (autoSave) {
        await conversationService.saveMessage(conversation.id, userMessage);
      }

      // Send to Claude with context if enabled
      const requestPayload = {
        message: content,
        conversationId: conversation.id,
        messageHistory: enableContext ? getMessageHistory(20) : [],
        signal: abortControllerRef.current.signal
      };

      const response = await claudeService.sendMessage(requestPayload);

      // Create assistant message
      const assistantMessage: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
        metadata: {
          tokenCount: response.tokenCount,
          processingTime: response.processingTime,
          artifacts: response.artifacts,
          context: response.context
        }
      };

      // Add assistant message to state
      setMessages(prev => [...prev, assistantMessage]);

      // Save assistant message
      if (autoSave) {
        await conversationService.saveMessage(conversation.id, assistantMessage);
      }

      // Update conversation title if it's the first exchange
      if (messages.length === 0 && conversation.title === 'Nueva conversación') {
        const newTitle = generateConversationTitle(content);
        await updateConversationTitle(newTitle);
      }

      // Trim messages if exceeding max limit
      if (messages.length > maxMessages) {
        const trimmedMessages = messages.slice(-maxMessages);
        setMessages(trimmedMessages);
      }

      return assistantMessage;

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        console.log('Message sending was cancelled');
        return null;
      }

      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      console.error('Error sending message:', err);
      
      // Remove the user message on error
      setMessages(prev => prev.slice(0, -1));
      
      return null;
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  }, [conversation, sending, messages, autoSave, enableContext, maxMessages]);

  const updateConversationTitle = useCallback(async (title: string) => {
    if (!conversation) return;

    try {
      const updatedConversation = { ...conversation, title, updatedAt: new Date() };
      setConversation(updatedConversation);
      
      if (autoSave) {
        await conversationService.updateConversation(conversation.id, { title });
      }
    } catch (err) {
      console.error('Failed to update conversation title:', err);
      setError('Failed to update conversation title');
    }
  }, [conversation, autoSave]);

  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      
      if (autoSave && conversation) {
        await conversationService.deleteMessage(conversation.id, messageId);
      }
    } catch (err) {
      console.error('Failed to delete message:', err);
      setError('Failed to delete message');
    }
  }, [conversation, autoSave]);

  const retryMessage = useCallback(async (messageId: string) => {
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1) return;

    const message = messages[messageIndex];
    if (message.role !== 'user') return;

    // Remove all messages after the selected message
    setMessages(prev => prev.slice(0, messageIndex));
    
    // Resend the message
    await sendMessage(message.content);
  }, [messages, sendMessage]);

  const clearConversation = useCallback(() => {
    setMessages([]);
    setError(null);
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const getMessageHistory = useCallback((limit?: number): Message[] => {
    const history = messages.slice();
    return limit ? history.slice(-limit) : history;
  }, [messages]);

  const exportConversation = useCallback((): string => {
    if (!conversation) return '';

    const exportData = {
      conversation,
      messages,
      exportedAt: new Date().toISOString()
    };

    return JSON.stringify(exportData, null, 2);
  }, [conversation, messages]);

  const getConversationSummary = useCallback(async (): Promise<string> => {
    if (!conversation || messages.length === 0) return '';

    try {
      const summary = await conversationService.generateSummary(conversation.id);
      return summary;
    } catch (err) {
      console.error('Failed to generate summary:', err);
      return 'Unable to generate summary';
    }
  }, [conversation, messages]);

  // Utility function to generate conversation title from first message
  const generateConversationTitle = (firstMessage: string): string => {
    const words = firstMessage.trim().split(/\s+/).slice(0, 6);
    let title = words.join(' ');
    
    if (title.length > 50) {
      title = title.substring(0, 47) + '...';
    } else if (words.length === 6 && firstMessage.trim().split(/\s+/).length > 6) {
      title += '...';
    }
    
    return title || 'Nueva conversación';
  };

  return {
    // State
    conversation,
    messages,
    loading,
    sending,
    error,
    
    // Actions
    sendMessage,
    loadConversation,
    createNewConversation,
    updateConversationTitle,
    deleteMessage,
    retryMessage,
    clearConversation,
    
    // Utilities
    getMessageHistory,
    exportConversation,
    getConversationSummary
  };
}