// Base types for chat functionality
export type MessageRole = 'user' | 'assistant' | 'system';

export interface BaseMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
}

export interface MessageMetadata {
  tokenCount?: number;
  processingTime?: number;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  finishReason?: 'stop' | 'max_tokens' | 'tool_use' | 'error';
  artifacts?: ArtifactReference[];
  context?: MessageContext;
  usage?: TokenUsage;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface Message extends BaseMessage {
  conversationId: string;
  metadata?: MessageMetadata;
}

export interface ArtifactReference {
  id: string;
  type: string;
  title: string;
  size?: number;
}

export interface MessageContext {
  relevantMessages?: string[];
  similarConversations?: string[];
  topics?: string[];
  relatedArtifacts?: string[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost?: number;
}

// Conversation types
export interface ConversationMetadata {
  topics?: string[];
  summary?: string;
  lastActivity?: Date;
  model?: string;
  totalTokens?: number;
  estimatedCost?: number;
  messageCount?: number;
  participantCount?: number;
  language?: string;
  tags?: string[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  metadata?: ConversationMetadata;
}

// Chat interface types
export interface ChatState {
  messages: Message[];
  isTyping: boolean;
  isLoading: boolean;
  error: string | null;
  currentConversationId: string | null;
}

export interface SendMessageOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
  stream?: boolean;
  includeContext?: boolean;
  retryOnError?: boolean;
  timeout?: number;
}

export interface MessageStreamChunk {
  type: 'start' | 'content' | 'artifact' | 'end' | 'error';
  content?: string;
  artifact?: ArtifactReference;
  metadata?: Partial<MessageMetadata>;
  error?: string;
}

export interface MessageDraft {
  content: string;
  attachments?: File[];
  replyToId?: string;
  options?: SendMessageOptions;
}

// Typing indicator types
export interface TypingIndicator {
  userId: string;
  conversationId: string;
  startedAt: Date;
  lastSeen: Date;
}

// Message actions
export type MessageAction = 
  | 'edit'
  | 'delete'
  | 'copy'
  | 'retry'
  | 'bookmark'
  | 'share'
  | 'export'
  | 'translate';

export interface MessageActionHandler {
  action: MessageAction;
  handler: (message: Message) => void | Promise<void>;
  enabled?: (message: Message) => boolean;
  label?: string;
  icon?: string;
}

// Search and filter types
export interface ChatFilters {
  search?: string;
  role?: MessageRole;
  dateRange?: {
    start: Date;
    end: Date;
  };
  hasArtifacts?: boolean;
  topics?: string[];
  minTokens?: number;
  maxTokens?: number;
}

export interface ConversationFilters {
  search?: string;
  topics?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  hasMessages?: boolean;
  messageCountRange?: {
    min: number;
    max: number;
  };
  model?: string;
  language?: string;
  tags?: string[];
  sortBy?: 'createdAt' | 'updatedAt' | 'messageCount' | 'title' | 'relevance';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

// Export types
export interface ChatExportOptions {
  format: 'json' | 'markdown' | 'txt' | 'pdf' | 'html';
  includeMetadata?: boolean;
  includeArtifacts?: boolean;
  includeTimestamps?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  messageLimit?: number;
}

export interface ConversationExport {
  conversation: Conversation;
  messages: Message[];
  artifacts?: any[];
  exportedAt: Date;
  format: string;
  version: string;
}

// Import types
export interface ChatImportResult {
  conversation: Conversation;
  messages: Message[];
  artifacts?: any[];
  warnings?: string[];
  errors?: string[];
}

// Collaboration types
export interface ConversationShare {
  id: string;
  conversationId: string;
  permissions: 'view' | 'comment' | 'edit';
  expiresAt?: Date;
  password?: string;
  url: string;
  createdAt: Date;
  accessCount: number;
}

export interface CollaborationSettings {
  allowSharing: boolean;
  defaultPermissions: 'view' | 'comment' | 'edit';
  requirePassword: boolean;
  maxShareDuration: number; // days
  allowAnonymousAccess: boolean;
}

// Notification types
export interface ChatNotification {
  id: string;
  type: 'message' | 'mention' | 'share' | 'error' | 'system';
  title: string;
  message: string;
  conversationId?: string;
  messageId?: string;
  read: boolean;
  createdAt: Date;
  expiresAt?: Date;
  actions?: Array<{
    label: string;
    action: string;
    primary?: boolean;
  }>;
}

// Theme and customization
export interface ChatTheme {
  name: string;
  colors: {
    background: string;
    surface: string;
    primary: string;
    secondary: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    info: string;
  };
  fonts: {
    body: string;
    code: string;
    heading: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
}

export interface ChatCustomization {
  theme: ChatTheme;
  messageDisplayOptions: {
    showTimestamps: boolean;
    showTokenCounts: boolean;
    showMetadata: boolean;
    compactMode: boolean;
    markdownRendering: boolean;
    codeHighlighting: boolean;
    latexRendering: boolean;
  };
  editorOptions: {
    fontSize: number;
    fontFamily: string;
    lineHeight: number;
    tabSize: number;
    wordWrap: boolean;
    showLineNumbers: boolean;
    autocomplete: boolean;
    spellCheck: boolean;
  };
  behaviorOptions: {
    autoSave: boolean;
    autoSaveInterval: number;
    confirmDelete: boolean;
    enterToSend: boolean;
    ctrlEnterToSend: boolean;
    showTypingIndicators: boolean;
    enableSounds: boolean;
    enableNotifications: boolean;
  };
}

// Analytics types
export interface ChatAnalytics {
  totalMessages: number;
  totalConversations: number;
  totalTokens: number;
  averageMessagesPerConversation: number;
  averageTokensPerMessage: number;
  mostActiveHours: Array<{
    hour: number;
    messageCount: number;
  }>;
  topicsDistribution: Array<{
    topic: string;
    count: number;
    percentage: number;
  }>;
  modelUsage: Array<{
    model: string;
    count: number;
    totalTokens: number;
    cost: number;
  }>;
  timeRangeStats: {
    daily: number[];
    weekly: number[];
    monthly: number[];
  };
  responseTimeStats: {
    average: number;
    median: number;
    min: number;
    max: number;
    p95: number;
  };
}

// Event types
export interface ChatEvent {
  type: string;
  conversationId: string;
  messageId?: string;
  userId?: string;
  timestamp: Date;
  data?: any;
}

export type ChatEventType = 
  | 'message_sent'
  | 'message_received'
  | 'message_edited'
  | 'message_deleted'
  | 'conversation_created'
  | 'conversation_updated'
  | 'conversation_deleted'
  | 'typing_start'
  | 'typing_stop'
  | 'user_joined'
  | 'user_left'
  | 'artifact_created'
  | 'artifact_updated'
  | 'context_updated'
  | 'error_occurred';

// Validation types
export interface ValidationRule {
  field: string;
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'custom';
  value?: any;
  message: string;
  validator?: (value: any) => boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    field: string;
    message: string;
  }>;
}

// Performance types
export interface PerformanceMetrics {
  messageRenderTime: number;
  conversationLoadTime: number;
  searchResponseTime: number;
  artifactRenderTime: number;
  memoryUsage: number;
  networkRequests: Array<{
    url: string;
    method: string;
    duration: number;
    size: number;
    status: number;
  }>;
}

// Error types
export interface ChatError extends Error {
  code: string;
  conversationId?: string;
  messageId?: string;
  retryable: boolean;
  timestamp: Date;
  context?: any;
}

export type ChatErrorCode = 
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'VALIDATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'TIMEOUT_ERROR'
  | 'UNKNOWN_ERROR';

// Utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type MessageWithoutId = Omit<Message, 'id'>;

export type ConversationWithoutId = Omit<Conversation, 'id'>;

export type TimestampFields = 'createdAt' | 'updatedAt' | 'timestamp';

export type WithTimestamps<T> = T & {
  [K in TimestampFields]: Date;
};

export type WithoutTimestamps<T> = Omit<T, TimestampFields>;