import { useState, useEffect, useCallback, useRef } from 'react';

export enum WebSocketReadyState {
  CONNECTING = 0,
  OPEN = 1,
  CLOSING = 2,
  CLOSED = 3,
}

export interface WebSocketMessage {
  id?: string;
  type: string;
  data: any;
  timestamp?: number;
}

export interface WebSocketError {
  error: Event | Error;
  timestamp: number;
  reconnectAttempt?: number;
}

interface UseWebSocketOptions {
  // Connection options
  protocols?: string | string[];
  reconnect?: boolean;
  reconnectInterval?: number;
  reconnectDecay?: number;
  reconnectAttempts?: number;
  
  // Message handling
  retryFailedMessages?: boolean;
  messageQueue?: boolean;
  heartbeat?: boolean;
  heartbeatInterval?: number;
  
  // Event handlers
  onOpen?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: WebSocketError) => void;
  onMessage?: (message: WebSocketMessage) => void;
  onReconnect?: (attempt: number) => void;
  
  // Filtering
  filter?: (message: WebSocketMessage) => boolean;
  transform?: (message: any) => WebSocketMessage;
}

interface UseWebSocketReturn {
  // Connection state
  readyState: WebSocketReadyState;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  
  // Data
  lastMessage: WebSocketMessage | null;
  messageHistory: WebSocketMessage[];
  connectionError: WebSocketError | null;
  
  // Actions
  sendMessage: (message: WebSocketMessage) => boolean;
  sendJsonMessage: (data: any, type?: string) => boolean;
  disconnect: () => void;
  reconnect: () => void;
  
  // Stats
  getWebSocket: () => WebSocket | null;
  connectionAttempts: number;
  messagesReceived: number;
  messagesSent: number;
}

export function useWebSocket(
  url: string | null,
  options: UseWebSocketOptions = {}
): UseWebSocketReturn {
  const {
    protocols,
    reconnect = true,
    reconnectInterval = 3000,
    reconnectDecay = 1.5,
    reconnectAttempts = 5,
    retryFailedMessages = true,
    messageQueue = true,
    heartbeat = false,
    heartbeatInterval = 30000,
    onOpen,
    onClose,
    onError,
    onMessage,
    onReconnect,
    filter,
    transform
  } = options;

  // State
  const [readyState, setReadyState] = useState<WebSocketReadyState>(WebSocketReadyState.CLOSED);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [messageHistory, setMessageHistory] = useState<WebSocketMessage[]>([]);
  const [connectionError, setConnectionError] = useState<WebSocketError | null>(null);
  const [connectionAttempts, setConnectionAttempts] = useState(0);
  const [messagesReceived, setMessagesReceived] = useState(0);
  const [messagesSent, setMessagesSent] = useState(0);

  // Refs
  const webSocketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const messageQueueRef = useRef<WebSocketMessage[]>([]);
  const failedMessagesRef = useRef<WebSocketMessage[]>([]);
  const shouldReconnectRef = useRef(true);
  const reconnectAttemptsRef = useRef(0);

  // Derived state
  const connectionStatus = (() => {
    switch (readyState) {
      case WebSocketReadyState.CONNECTING:
        return 'connecting';
      case WebSocketReadyState.OPEN:
        return 'connected';
      case WebSocketReadyState.CLOSING:
      case WebSocketReadyState.CLOSED:
        return connectionError ? 'error' : 'disconnected';
      default:
        return 'disconnected';
    }
  })();

  // Clear timeouts
  const clearTimeouts = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  // Start heartbeat
  const startHeartbeat = useCallback(() => {
    if (!heartbeat || !webSocketRef.current) return;

    clearTimeouts();
    heartbeatIntervalRef.current = setInterval(() => {
      if (webSocketRef.current?.readyState === WebSocketReadyState.OPEN) {
        sendJsonMessage({ type: 'ping' }, 'heartbeat');
      }
    }, heartbeatInterval);
  }, [heartbeat, heartbeatInterval]);

  // Send queued messages
  const sendQueuedMessages = useCallback(() => {
    if (!webSocketRef.current || webSocketRef.current.readyState !== WebSocketReadyState.OPEN) {
      return;
    }

    // Send messages from queue
    while (messageQueueRef.current.length > 0) {
      const message = messageQueueRef.current.shift();
      if (message) {
        try {
          webSocketRef.current.send(JSON.stringify(message));
          setMessagesSent(prev => prev + 1);
        } catch (error) {
          console.error('Failed to send queued message:', error);
          if (retryFailedMessages) {
            failedMessagesRef.current.push(message);
          }
        }
      }
    }

    // Retry failed messages
    if (retryFailedMessages) {
      while (failedMessagesRef.current.length > 0) {
        const message = failedMessagesRef.current.shift();
        if (message) {
          try {
            webSocketRef.current.send(JSON.stringify(message));
            setMessagesSent(prev => prev + 1);
          } catch (error) {
            console.error('Failed to retry message:', error);
            failedMessagesRef.current.push(message);
            break; // Stop retrying if one fails
          }
        }
      }
    }
  }, [retryFailedMessages]);

  // Connect WebSocket
  const connect = useCallback(() => {
    if (!url || webSocketRef.current?.readyState === WebSocketReadyState.CONNECTING) {
      return;
    }

    try {
      setConnectionError(null);
      setReadyState(WebSocketReadyState.CONNECTING);

      const ws = new WebSocket(url, protocols);
      webSocketRef.current = ws;

      ws.onopen = (event) => {
        setReadyState(WebSocketReadyState.OPEN);
        setConnectionAttempts(prev => prev + 1);
        reconnectAttemptsRef.current = 0;
        
        // Send queued messages
        sendQueuedMessages();
        
        // Start heartbeat
        startHeartbeat();
        
        onOpen?.(event);
      };

      ws.onmessage = (event) => {
        try {
          const rawData = JSON.parse(event.data);
          const message: WebSocketMessage = transform ? transform(rawData) : {
            type: rawData.type || 'message',
            data: rawData.data || rawData,
            timestamp: Date.now(),
            id: rawData.id
          };

          // Filter message if filter function provided
          if (filter && !filter(message)) {
            return;
          }

          setLastMessage(message);
          setMessageHistory(prev => [...prev.slice(-99), message]); // Keep last 100 messages
          setMessagesReceived(prev => prev + 1);
          
          onMessage?.(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onclose = (event) => {
        setReadyState(WebSocketReadyState.CLOSED);
        clearTimeouts();
        
        onClose?.(event);

        // Attempt reconnection if enabled and not manually closed
        if (reconnect && shouldReconnectRef.current && reconnectAttemptsRef.current < reconnectAttempts) {
          const attempt = reconnectAttemptsRef.current + 1;
          const delay = reconnectInterval * Math.pow(reconnectDecay, attempt - 1);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current = attempt;
            onReconnect?.(attempt);
            connect();
          }, delay);
        }
      };

      ws.onerror = (event) => {
        const error: WebSocketError = {
          error: event,
          timestamp: Date.now(),
          reconnectAttempt: reconnectAttemptsRef.current
        };
        
        setConnectionError(error);
        onError?.(error);
      };

    } catch (error) {
      const wsError: WebSocketError = {
        error: error instanceof Error ? error : new Error('Connection failed'),
        timestamp: Date.now(),
        reconnectAttempt: reconnectAttemptsRef.current
      };
      
      setConnectionError(wsError);
      onError?.(wsError);
    }
  }, [url, protocols, reconnect, reconnectInterval, reconnectDecay, reconnectAttempts, onOpen, onClose, onError, onMessage, onReconnect, filter, transform, sendQueuedMessages, startHeartbeat]);

  // Disconnect WebSocket
  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    clearTimeouts();
    
    if (webSocketRef.current) {
      if (webSocketRef.current.readyState === WebSocketReadyState.OPEN) {
        setReadyState(WebSocketReadyState.CLOSING);
      }
      webSocketRef.current.close();
      webSocketRef.current = null;
    }
  }, [clearTimeouts]);

  // Reconnect WebSocket
  const reconnectWebSocket = useCallback(() => {
    disconnect();
    shouldReconnectRef.current = true;
    reconnectAttemptsRef.current = 0;
    setTimeout(connect, 100);
  }, [disconnect, connect]);

  // Send message
  const sendMessage = useCallback((message: WebSocketMessage): boolean => {
    if (!webSocketRef.current) {
      if (messageQueue) {
        messageQueueRef.current.push(message);
        return true;
      }
      return false;
    }

    if (webSocketRef.current.readyState !== WebSocketReadyState.OPEN) {
      if (messageQueue) {
        messageQueueRef.current.push(message);
        return true;
      }
      return false;
    }

    try {
      const messageToSend = {
        ...message,
        timestamp: message.timestamp || Date.now(),
        id: message.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      webSocketRef.current.send(JSON.stringify(messageToSend));
      setMessagesSent(prev => prev + 1);
      return true;
    } catch (error) {
      console.error('Failed to send message:', error);
      
      if (retryFailedMessages) {
        failedMessagesRef.current.push(message);
      }
      
      return false;
    }
  }, [messageQueue, retryFailedMessages]);

  // Send JSON message (convenience method)
  const sendJsonMessage = useCallback((data: any, type: string = 'message'): boolean => {
    return sendMessage({ type, data });
  }, [sendMessage]);

  // Get WebSocket instance
  const getWebSocket = useCallback((): WebSocket | null => {
    return webSocketRef.current;
  }, []);

  // Connect on mount if URL provided
  useEffect(() => {
    if (url) {
      shouldReconnectRef.current = true;
      connect();
    }

    return () => {
      shouldReconnectRef.current = false;
      disconnect();
    };
  }, [url]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimeouts();
      disconnect();
    };
  }, [clearTimeouts, disconnect]);

  return {
    // Connection state
    readyState,
    connectionStatus,
    
    // Data
    lastMessage,
    messageHistory,
    connectionError,
    
    // Actions
    sendMessage,
    sendJsonMessage,
    disconnect,
    reconnect: reconnectWebSocket,
    
    // Utils
    getWebSocket,
    connectionAttempts,
    messagesReceived,
    messagesSent
  };
}

// Specialized hook for Claude chat WebSocket
export function useChatWebSocket(
  conversationId: string | null,
  options: Omit<UseWebSocketOptions, 'transform' | 'filter'> = {}
) {
  const url = conversationId 
    ? `${process.env.REACT_APP_WS_URL || 'ws://localhost:8000'}/ws/chat/${conversationId}`
    : null;

  return useWebSocket(url, {
    ...options,
    heartbeat: true,
    messageQueue: true,
    retryFailedMessages: true,
    transform: (rawData) => ({
      type: rawData.type || 'chat_message',
      data: rawData,
      timestamp: rawData.timestamp || Date.now(),
      id: rawData.id || rawData.messageId
    }),
    filter: (message) => {
      // Filter out heartbeat responses
      return message.type !== 'pong';
    }
  });
}

// Hook for real-time typing indicators
export function useTypingIndicator(webSocket: UseWebSocketReturn, userId: string) {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startTyping = useCallback(() => {
    webSocket.sendJsonMessage({ userId, typing: true }, 'typing_start');
    
    // Auto-stop typing after 3 seconds of inactivity
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [webSocket, userId]);

  const stopTyping = useCallback(() => {
    webSocket.sendJsonMessage({ userId, typing: false }, 'typing_stop');
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, [webSocket, userId]);

  // Handle typing messages
  useEffect(() => {
    if (!webSocket.lastMessage) return;

    const { type, data } = webSocket.lastMessage;
    
    if (type === 'typing_start' && data.userId !== userId) {
      setTypingUsers(prev => [...new Set([...prev, data.userId])]);
    } else if (type === 'typing_stop' && data.userId !== userId) {
      setTypingUsers(prev => prev.filter(id => id !== data.userId));
    }
  }, [webSocket.lastMessage, userId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    typingUsers,
    startTyping,
    stopTyping,
    isTyping: typingUsers.length > 0
  };
}