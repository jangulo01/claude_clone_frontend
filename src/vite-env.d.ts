/// <reference types="vite/client" />

interface ImportMetaEnv {
  // App configuration
  readonly VITE_APP_TITLE: string
  readonly VITE_APP_VERSION: string
  readonly VITE_APP_DESCRIPTION: string

  // API configuration
  readonly VITE_API_URL: string
  readonly VITE_WS_URL: string
  readonly VITE_API_TIMEOUT: string

  // Authentication
  readonly VITE_AUTH_PROVIDER: string
  readonly VITE_AUTH_CLIENT_ID: string
  readonly VITE_AUTH_DOMAIN: string

  // External services
  readonly VITE_CLAUDE_API_URL: string
  readonly VITE_OPENAI_API_URL: string
  readonly VITE_ANTHROPIC_API_KEY: string

  // Analytics
  readonly VITE_GA_MEASUREMENT_ID: string
  readonly VITE_MIXPANEL_TOKEN: string
  readonly VITE_HOTJAR_ID: string

  // Error tracking
  readonly VITE_SENTRY_DSN: string
  readonly VITE_SENTRY_ENVIRONMENT: string

  // Feature flags
  readonly VITE_ENABLE_PWA: string
  readonly VITE_ENABLE_ANALYTICS: string
  readonly VITE_ENABLE_ERROR_TRACKING: string
  readonly VITE_ENABLE_DEV_TOOLS: string
  readonly VITE_ENABLE_MOCK_API: string

  // Development
  readonly VITE_DEV_SERVER_PORT: string
  readonly VITE_PREVIEW_PORT: string
  readonly VITE_LOG_LEVEL: string

  // Storage
  readonly VITE_STORAGE_PREFIX: string
  readonly VITE_CACHE_TTL: string

  // UI configuration
  readonly VITE_DEFAULT_THEME: string
  readonly VITE_DEFAULT_LANGUAGE: string
  readonly VITE_MAX_FILE_SIZE: string
  readonly VITE_SUPPORTED_FILE_TYPES: string

  // Chat configuration
  readonly VITE_MAX_MESSAGE_LENGTH: string
  readonly VITE_MAX_CONVERSATION_HISTORY: string
  readonly VITE_TYPING_INDICATOR_DELAY: string
  readonly VITE_AUTO_SAVE_INTERVAL: string

  // Performance
  readonly VITE_LAZY_LOADING_THRESHOLD: string
  readonly VITE_VIRTUAL_SCROLL_THRESHOLD: string
  readonly VITE_IMAGE_OPTIMIZATION: string

  // Security
  readonly VITE_CSP_NONCE: string
  readonly VITE_ALLOWED_ORIGINS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Global type declarations
declare global {
  interface Window {
    // Development tools
    __CLAUDE_CLONE_DEV__?: {
      queryClient: import('react-query').QueryClient
      clearCache: () => void
      invalidateQueries: (key?: string) => void
      version: string
    }

    // Analytics
    gtag?: (...args: any[]) => void
    mixpanel?: any
    hj?: (...args: any[]) => void

    // Error tracking
    Sentry?: any

    // Service worker
    workbox?: any

    // Performance monitoring
    webVitals?: any

    // Chat-specific globals
    __CHAT_CONFIG__?: {
      maxMessageLength: number
      maxConversationHistory: number
      typingIndicatorDelay: number
      autoSaveInterval: number
    }

    // Theme configuration
    __THEME_CONFIG__?: {
      defaultTheme: 'light' | 'dark' | 'system'
      themes: string[]
      colorSchemes: Record<string, any>
    }

    // Monaco Editor globals
    monaco?: typeof import('monaco-editor')
    
    // Socket.io globals
    io?: typeof import('socket.io-client').io
  }

  // Custom events
  interface WindowEventMap {
    'theme-change': CustomEvent<{ theme: 'light' | 'dark' | 'system' }>
    'conversation-update': CustomEvent<{ conversationId: string, type: string }>
    'message-received': CustomEvent<{ messageId: string, conversationId: string }>
    'artifact-created': CustomEvent<{ artifactId: string, type: string }>
    'online-status-change': CustomEvent<{ isOnline: boolean }>
    'notification': CustomEvent<{ type: string, message: string, duration?: number }>
  }

  // Environment detection
  const __DEV__: boolean
  const __PROD__: boolean
  const __TEST__: boolean
  const __APP_VERSION__: string
  const __BUILD_TIME__: string
}

// Module declarations for assets
declare module '*.svg' {
  import React = require('react')
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement>>
  const src: string
  export default src
}

declare module '*.png' {
  const src: string
  export default src
}

declare module '*.jpg' {
  const src: string
  export default src
}

declare module '*.jpeg' {
  const src: string
  export default src
}

declare module '*.gif' {
  const src: string
  export default src
}

declare module '*.webp' {
  const src: string
  export default src
}

declare module '*.ico' {
  const src: string
  export default src
}

declare module '*.bmp' {
  const src: string
  export default src
}

// CSS modules
declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}

declare module '*.module.scss' {
  const classes: { readonly [key: string]: string }
  export default classes
}

declare module '*.module.sass' {
  const classes: { readonly [key: string]: string }
  export default classes
}

// Web Workers
declare module '*.worker.ts' {
  class WebpackWorker extends Worker {
    constructor()
  }
  export default WebpackWorker
}

declare module '*.worker.js' {
  class WebpackWorker extends Worker {
    constructor()
  }
  export default WebpackWorker
}

// Text files
declare module '*.txt' {
  const content: string
  export default content
}

declare module '*.md' {
  const content: string
  export default content
}

// Data files
declare module '*.json' {
  const value: any
  export default value
}

declare module '*.yaml' {
  const value: any
  export default value
}

declare module '*.yml' {
  const value: any
  export default value
}

declare module '*.toml' {
  const value: any
  export default value
}

// Font files
declare module '*.woff' {
  const src: string
  export default src
}

declare module '*.woff2' {
  const src: string
  export default src
}

declare module '*.eot' {
  const src: string
  export default src
}

declare module '*.ttf' {
  const src: string
  export default src
}

declare module '*.otf' {
  const src: string
  export default src
}

// Audio/Video files
declare module '*.mp4' {
  const src: string
  export default src
}

declare module '*.webm' {
  const src: string
  export default src
}

declare module '*.ogg' {
  const src: string
  export default src
}

declare module '*.mp3' {
  const src: string
  export default src
}

declare module '*.wav' {
  const src: string
  export default src
}

declare module '*.flac' {
  const src: string
  export default src
}

declare module '*.aac' {
  const src: string
  export default src
}

// WebAssembly
declare module '*.wasm' {
  const src: string
  export default src
}

// PDF files
declare module '*.pdf' {
  const src: string
  export default src
}

// External library augmentations
declare module 'react-query' {
  interface QueryMeta {
    errorMessage?: string
    successMessage?: string
    showLoading?: boolean
  }
}

declare module 'react-router-dom' {
  interface RouteObject {
    meta?: {
      title?: string
      description?: string
      requiresAuth?: boolean
      roles?: string[]
    }
  }
}

// Utility type for environment variables
type EnvVar<T = string> = T extends 'true' | 'false' 
  ? boolean 
  : T extends `${number}` 
    ? number 
    : string

// Helper type for feature flags
type FeatureFlag = 'true' | 'false' | '1' | '0' | 'on' | 'off' | 'enabled' | 'disabled'

// Export types for use in components
export type {
  ImportMetaEnv,
  EnvVar,
  FeatureFlag
}