import { ArtifactType, ArtifactLanguage } from '../types/artifacts';
import { MessageRole } from '../types/chat';

// API Configuration
export const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  WS_URL: process.env.REACT_APP_WS_URL || 'ws://localhost:8000',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
} as const;

// Application Limits
export const LIMITS = {
  MAX_MESSAGE_LENGTH: 50000,
  MAX_CONVERSATION_TITLE_LENGTH: 100,
  MAX_ARTIFACT_TITLE_LENGTH: 100,
  MAX_ARTIFACT_SIZE: 1024 * 1024, // 1MB
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  MAX_CONVERSATIONS: 1000,
  MAX_MESSAGES_PER_CONVERSATION: 10000,
  MAX_ARTIFACTS_PER_USER: 5000,
  MAX_SEARCH_RESULTS: 100,
  MAX_CONTEXT_ITEMS: 50,
  MAX_TAGS_PER_ARTIFACT: 10,
  MAX_TAG_LENGTH: 30,
  MIN_SEARCH_QUERY_LENGTH: 2,
  MAX_SEARCH_QUERY_LENGTH: 200,
} as const;

// Default Values
export const DEFAULTS = {
  CONVERSATION_TITLE: 'Nueva conversación',
  MODEL: 'claude-3-sonnet-20240229',
  TEMPERATURE: 0.7,
  MAX_TOKENS: 4000,
  CONTEXT_LENGTH: 4000,
  AUTO_SAVE_INTERVAL: 5000, // 5 seconds
  DEBOUNCE_DELAY: 300,
  PAGINATION_LIMIT: 20,
  SEARCH_DEBOUNCE: 500,
} as const;

// Claude Models
export const CLAUDE_MODELS = {
  'claude-3-opus-20240229': {
    name: 'Claude 3 Opus',
    description: 'Most capable model, best for complex tasks',
    maxTokens: 200000,
    costPer1kTokens: 0.015,
    capabilities: ['reasoning', 'analysis', 'creative-writing', 'code', 'math'],
    contextWindow: 200000,
  },
  'claude-3-sonnet-20240229': {
    name: 'Claude 3 Sonnet',
    description: 'Balanced performance and speed',
    maxTokens: 200000,
    costPer1kTokens: 0.003,
    capabilities: ['reasoning', 'analysis', 'writing', 'code'],
    contextWindow: 200000,
  },
  'claude-3-haiku-20240307': {
    name: 'Claude 3 Haiku',
    description: 'Fastest model, good for simple tasks',
    maxTokens: 200000,
    costPer1kTokens: 0.00025,
    capabilities: ['writing', 'simple-reasoning', 'code'],
    contextWindow: 200000,
  },
} as const;

// Artifact Type Configuration
export const ARTIFACT_TYPES: Record<ArtifactType, {
  name: string;
  description: string;
  fileExtensions: string[];
  mimeType: string;
  supportsExecution: boolean;
  supportedLanguages?: ArtifactLanguage[];
  defaultLanguage?: ArtifactLanguage;
  icon: string;
  color: string;
  previewModes: ('code' | 'preview' | 'split')[];
}> = {
  code: {
    name: 'Code',
    description: 'Source code in various programming languages',
    fileExtensions: ['js', 'ts', 'py', 'java', 'cpp', 'c', 'cs', 'go', 'rs', 'php', 'rb'],
    mimeType: 'text/plain',
    supportsExecution: true,
    supportedLanguages: ['javascript', 'typescript', 'python', 'java', 'cpp', 'csharp', 'go', 'rust', 'php', 'ruby'],
    defaultLanguage: 'javascript',
    icon: '💻',
    color: '#3b82f6',
    previewModes: ['code', 'split'],
  },
  html: {
    name: 'HTML',
    description: 'HTML documents with CSS and JavaScript',
    fileExtensions: ['html', 'htm'],
    mimeType: 'text/html',
    supportsExecution: true,
    defaultLanguage: 'html',
    icon: '🌐',
    color: '#10b981',
    previewModes: ['code', 'preview', 'split'],
  },
  react: {
    name: 'React',
    description: 'React components and applications',
    fileExtensions: ['jsx', 'tsx'],
    mimeType: 'text/jsx',
    supportsExecution: true,
    supportedLanguages: ['javascript', 'typescript'],
    defaultLanguage: 'javascript',
    icon: '⚛️',
    color: '#06b6d4',
    previewModes: ['code', 'preview', 'split'],
  },
  markdown: {
    name: 'Markdown',
    description: 'Markdown documents and documentation',
    fileExtensions: ['md', 'markdown'],
    mimeType: 'text/markdown',
    supportsExecution: false,
    icon: '📝',
    color: '#6b7280',
    previewModes: ['code', 'preview', 'split'],
  },
  svg: {
    name: 'SVG',
    description: 'Scalable Vector Graphics',
    fileExtensions: ['svg'],
    mimeType: 'image/svg+xml',
    supportsExecution: false,
    icon: '🎨',
    color: '#8b5cf6',
    previewModes: ['code', 'preview', 'split'],
  },
  mermaid: {
    name: 'Mermaid',
    description: 'Mermaid diagrams and flowcharts',
    fileExtensions: ['mmd', 'mermaid'],
    mimeType: 'text/plain',
    supportsExecution: false,
    icon: '📊',
    color: '#ec4899',
    previewModes: ['code', 'preview', 'split'],
  },
} as const;

// Programming Languages Configuration
export const LANGUAGES: Record<ArtifactLanguage, {
  name: string;
  fileExtensions: string[];
  mimeType: string;
  supportsExecution: boolean;
  syntax: string;
  icon: string;
  color: string;
  category: 'frontend' | 'backend' | 'systems' | 'mobile' | 'data' | 'web' | 'markup' | 'shell' | 'other';
}> = {
  javascript: {
    name: 'JavaScript',
    fileExtensions: ['js', 'mjs'],
    mimeType: 'text/javascript',
    supportsExecution: true,
    syntax: 'javascript',
    icon: '🟨',
    color: '#f7df1e',
    category: 'frontend',
  },
  typescript: {
    name: 'TypeScript',
    fileExtensions: ['ts'],
    mimeType: 'text/typescript',
    supportsExecution: true,
    syntax: 'typescript',
    icon: '🔷',
    color: '#3178c6',
    category: 'frontend',
  },
  python: {
    name: 'Python',
    fileExtensions: ['py', 'pyw'],
    mimeType: 'text/x-python',
    supportsExecution: true,
    syntax: 'python',
    icon: '🐍',
    color: '#3776ab',
    category: 'backend',
  },
  java: {
    name: 'Java',
    fileExtensions: ['java'],
    mimeType: 'text/x-java',
    supportsExecution: true,
    syntax: 'java',
    icon: '☕',
    color: '#ed8b00',
    category: 'backend',
  },
  cpp: {
    name: 'C++',
    fileExtensions: ['cpp', 'cxx', 'cc'],
    mimeType: 'text/x-c++src',
    supportsExecution: true,
    syntax: 'cpp',
    icon: '⚙️',
    color: '#00599c',
    category: 'systems',
  },
  csharp: {
    name: 'C#',
    fileExtensions: ['cs'],
    mimeType: 'text/x-csharp',
    supportsExecution: true,
    syntax: 'csharp',
    icon: '🔷',
    color: '#239120',
    category: 'backend',
  },
  go: {
    name: 'Go',
    fileExtensions: ['go'],
    mimeType: 'text/x-go',
    supportsExecution: true,
    syntax: 'go',
    icon: '🐹',
    color: '#00add8',
    category: 'backend',
  },
  rust: {
    name: 'Rust',
    fileExtensions: ['rs'],
    mimeType: 'text/x-rust',
    supportsExecution: true,
    syntax: 'rust',
    icon: '🦀',
    color: '#ce422b',
    category: 'systems',
  },
  php: {
    name: 'PHP',
    fileExtensions: ['php'],
    mimeType: 'text/x-php',
    supportsExecution: true,
    syntax: 'php',
    icon: '🐘',
    color: '#777bb4',
    category: 'backend',
  },
  ruby: {
    name: 'Ruby',
    fileExtensions: ['rb'],
    mimeType: 'text/x-ruby',
    supportsExecution: true,
    syntax: 'ruby',
    icon: '💎',
    color: '#cc342d',
    category: 'backend',
  },
  swift: {
    name: 'Swift',
    fileExtensions: ['swift'],
    mimeType: 'text/x-swift',
    supportsExecution: true,
    syntax: 'swift',
    icon: '🦉',
    color: '#fa7343',
    category: 'mobile',
  },
  kotlin: {
    name: 'Kotlin',
    fileExtensions: ['kt', 'kts'],
    mimeType: 'text/x-kotlin',
    supportsExecution: true,
    syntax: 'kotlin',
    icon: '🟣',
    color: '#7f52ff',
    category: 'mobile',
  },
  dart: {
    name: 'Dart',
    fileExtensions: ['dart'],
    mimeType: 'application/dart',
    supportsExecution: true,
    syntax: 'dart',
    icon: '🎯',
    color: '#0175c2',
    category: 'mobile',
  },
  css: {
    name: 'CSS',
    fileExtensions: ['css'],
    mimeType: 'text/css',
    supportsExecution: false,
    syntax: 'css',
    icon: '🎨',
    color: '#1572b6',
    category: 'web',
  },
  scss: {
    name: 'SCSS',
    fileExtensions: ['scss'],
    mimeType: 'text/x-scss',
    supportsExecution: false,
    syntax: 'scss',
    icon: '🎨',
    color: '#cf649a',
    category: 'web',
  },
  less: {
    name: 'Less',
    fileExtensions: ['less'],
    mimeType: 'text/x-less',
    supportsExecution: false,
    syntax: 'less',
    icon: '🎨',
    color: '#1d365d',
    category: 'web',
  },
  html: {
    name: 'HTML',
    fileExtensions: ['html', 'htm'],
    mimeType: 'text/html',
    supportsExecution: false,
    syntax: 'html',
    icon: '🌐',
    color: '#e34f26',
    category: 'markup',
  },
  xml: {
    name: 'XML',
    fileExtensions: ['xml'],
    mimeType: 'application/xml',
    supportsExecution: false,
    syntax: 'xml',
    icon: '📄',
    color: '#0060ac',
    category: 'markup',
  },
  json: {
    name: 'JSON',
    fileExtensions: ['json'],
    mimeType: 'application/json',
    supportsExecution: false,
    syntax: 'json',
    icon: '📋',
    color: '#000000',
    category: 'data',
  },
  yaml: {
    name: 'YAML',
    fileExtensions: ['yaml', 'yml'],
    mimeType: 'text/yaml',
    supportsExecution: false,
    syntax: 'yaml',
    icon: '📋',
    color: '#cb171e',
    category: 'data',
  },
  sql: {
    name: 'SQL',
    fileExtensions: ['sql'],
    mimeType: 'text/x-sql',
    supportsExecution: true,
    syntax: 'sql',
    icon: '🗃️',
    color: '#336791',
    category: 'data',
  },
  bash: {
    name: 'Bash',
    fileExtensions: ['sh', 'bash'],
    mimeType: 'text/x-shellscript',
    supportsExecution: true,
    syntax: 'bash',
    icon: '💻',
    color: '#4eaa25',
    category: 'shell',
  },
  powershell: {
    name: 'PowerShell',
    fileExtensions: ['ps1'],
    mimeType: 'text/x-powershell',
    supportsExecution: true,
    syntax: 'powershell',
    icon: '💻',
    color: '#012456',
    category: 'shell',
  },
  dockerfile: {
    name: 'Dockerfile',
    fileExtensions: ['dockerfile'],
    mimeType: 'text/x-dockerfile',
    supportsExecution: false,
    syntax: 'dockerfile',
    icon: '🐳',
    color: '#2496ed',
    category: 'other',
  },
  makefile: {
    name: 'Makefile',
    fileExtensions: ['makefile', 'mk'],
    mimeType: 'text/x-makefile',
    supportsExecution: false,
    syntax: 'makefile',
    icon: '⚙️',
    color: '#427819',
    category: 'other',
  },
  other: {
    name: 'Other',
    fileExtensions: ['txt'],
    mimeType: 'text/plain',
    supportsExecution: false,
    syntax: 'text',
    icon: '📄',
    color: '#6b7280',
    category: 'other',
  },
} as const;

// Message Role Configuration
export const MESSAGE_ROLES: Record<MessageRole, {
  name: string;
  color: string;
  icon: string;
  description: string;
}> = {
  user: {
    name: 'Usuario',
    color: '#3b82f6',
    icon: '👤',
    description: 'Mensaje del usuario',
  },
  assistant: {
    name: 'Claude',
    color: '#10b981',
    icon: '🤖',
    description: 'Respuesta del asistente',
  },
  system: {
    name: 'Sistema',
    color: '#6b7280',
    icon: '⚙️',
    description: 'Mensaje del sistema',
  },
} as const;

// Error Codes
export const ERROR_CODES = {
  // Network errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  CONNECTION_ERROR: 'CONNECTION_ERROR',
  
  // Authentication errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  
  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  REQUIRED_FIELD: 'REQUIRED_FIELD',
  
  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',
  
  // Rate limiting
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  
  // Server errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  MAINTENANCE_MODE: 'MAINTENANCE_MODE',
  
  // Application specific
  CONVERSATION_NOT_FOUND: 'CONVERSATION_NOT_FOUND',
  ARTIFACT_NOT_FOUND: 'ARTIFACT_NOT_FOUND',
  CONTEXT_BUILD_FAILED: 'CONTEXT_BUILD_FAILED',
  SEARCH_FAILED: 'SEARCH_FAILED',
  EXECUTION_FAILED: 'EXECUTION_FAILED',
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'claude-auth-token',
  REFRESH_TOKEN: 'claude-refresh-token',
  USER_PREFERENCES: 'claude-user-preferences',
  CONVERSATION_STORE: 'claude-conversation-store',
  ARTIFACT_STORE: 'claude-artifact-store',
  CONTEXT_STORE: 'claude-context-store',
  THEME: 'claude-theme',
  LANGUAGE: 'claude-language',
  EDITOR_SETTINGS: 'claude-editor-settings',
  SEARCH_HISTORY: 'claude-search-history',
} as const;

// Event Types
export const EVENT_TYPES = {
  // Chat events
  MESSAGE_SENT: 'message:sent',
  MESSAGE_RECEIVED: 'message:received',
  MESSAGE_TYPING: 'message:typing',
  MESSAGE_STOP_TYPING: 'message:stop_typing',
  
  // Conversation events
  CONVERSATION_CREATED: 'conversation:created',
  CONVERSATION_UPDATED: 'conversation:updated',
  CONVERSATION_DELETED: 'conversation:deleted',
  
  // Artifact events
  ARTIFACT_CREATED: 'artifact:created',
  ARTIFACT_UPDATED: 'artifact:updated',
  ARTIFACT_EXECUTED: 'artifact:executed',
  ARTIFACT_DELETED: 'artifact:deleted',
  
  // Context events
  CONTEXT_UPDATED: 'context:updated',
  SEARCH_PERFORMED: 'search:performed',
  
  // System events
  CONNECTION_ESTABLISHED: 'system:connected',
  CONNECTION_LOST: 'system:disconnected',
  ERROR_OCCURRED: 'system:error',
} as const;

// Theme Configuration
export const THEMES = {
  light: {
    name: 'Light',
    colors: {
      background: '#ffffff',
      surface: '#f8fafc',
      primary: '#3b82f6',
      secondary: '#64748b',
      accent: '#06b6d4',
      text: '#0f172a',
      textSecondary: '#64748b',
      border: '#e2e8f0',
      error: '#ef4444',
      warning: '#f59e0b',
      success: '#10b981',
      info: '#3b82f6',
    },
  },
  dark: {
    name: 'Dark',
    colors: {
      background: '#0f172a',
      surface: '#1e293b',
      primary: '#3b82f6',
      secondary: '#64748b',
      accent: '#06b6d4',
      text: '#f1f5f9',
      textSecondary: '#94a3b8',
      border: '#334155',
      error: '#ef4444',
      warning: '#f59e0b',
      success: '#10b981',
      info: '#3b82f6',
    },
  },
} as const;

// Feature Flags
export const FEATURES = {
  ARTIFACTS_ENABLED: true,
  CONTEXT_SEARCH_ENABLED: true,
  REAL_TIME_COLLABORATION: false,
  VOICE_INPUT: false,
  IMAGE_UPLOAD: false,
  FILE_UPLOAD: true,
  ANALYTICS: true,
  BETA_FEATURES: process.env.NODE_ENV === 'development',
} as const;

// URLs and Endpoints
export const URLS = {
  DOCUMENTATION: 'https://docs.claude.ai',
  SUPPORT: 'https://support.anthropic.com',
  PRIVACY_POLICY: 'https://www.anthropic.com/privacy',
  TERMS_OF_SERVICE: 'https://www.anthropic.com/terms',
  STATUS_PAGE: 'https://status.anthropic.com',
  GITHUB: 'https://github.com/anthropics/claude',
} as const;

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
  SEND_MESSAGE: ['Enter'],
  NEW_LINE: ['Shift+Enter'],
  NEW_CONVERSATION: ['Ctrl+N', 'Cmd+N'],
  SEARCH: ['Ctrl+K', 'Cmd+K'],
  TOGGLE_SIDEBAR: ['Ctrl+B', 'Cmd+B'],
  SAVE_ARTIFACT: ['Ctrl+S', 'Cmd+S'],
  COPY_MESSAGE: ['Ctrl+C', 'Cmd+C'],
  EDIT_MESSAGE: ['Ctrl+E', 'Cmd+E'],
  DELETE_MESSAGE: ['Delete'],
  FOCUS_INPUT: ['/'],
  CLOSE_MODAL: ['Escape'],
} as const;

// Regular Expressions
export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
  USERNAME: /^[a-zA-Z0-9_-]{3,20}$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
  ARTIFACT_MARKER: /<artifact\s+type="([^"]+)"\s+title="([^"]+)"(?:\s+language="([^"]+)")?>([\s\S]*?)<\/artifact>/g,
  CODE_BLOCK: /```(\w+)?\n([\s\S]*?)```/g,
  INLINE_CODE: /`([^`]+)`/g,
  MENTION: /@([a-zA-Z0-9_-]+)/g,
  HASHTAG: /#([a-zA-Z0-9_-]+)/g,
} as const;

// Time Constants
export const TIME = {
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000,
} as const;

// File Size Constants
export const FILE_SIZE = {
  KB: 1024,
  MB: 1024 * 1024,
  GB: 1024 * 1024 * 1024,
} as const;

export type AppConstants = typeof API_CONFIG & typeof LIMITS & typeof DEFAULTS;