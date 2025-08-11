import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from 'react-query'
import { ReactQueryDevtools } from 'react-query/devtools'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

// Import main App component
import App from './App'

// Import global styles
import './index.css'

// Import error boundary
import { ErrorBoundary } from '@/components/Shared/ErrorBoundary'

// Import service worker registration
import { registerSW } from './utils/serviceWorker'

// Import analytics (if enabled)
// import { initAnalytics } from './utils/analytics'

// Create React Query client with optimized configuration
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Cache data for 5 minutes by default
      staleTime: 5 * 60 * 1000,
      // Keep data in cache for 10 minutes
      cacheTime: 10 * 60 * 1000,
      // Retry failed requests 3 times
      retry: 3,
      // Retry with exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Refetch on window focus for fresh data
      refetchOnWindowFocus: true,
      // Don't refetch on reconnect by default
      refetchOnReconnect: false,
      // Don't refetch on mount if data is fresh
      refetchOnMount: true,
    },
    mutations: {
      // Retry mutations once on failure
      retry: 1,
      // Show error toast on mutation failure
      onError: (error: any) => {
        console.error('Mutation error:', error)
        // Toast will be handled by individual mutation hooks
      },
    },
  },
})

// Enhanced error boundary for development
const DevErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (import.meta.env.DEV) {
    return (
      <ErrorBoundary
        fallback={({ error, retry }) => (
          <div className="error-boundary">
            <h1>🐛 Development Error</h1>
            <details className="bg-red-50 p-4 rounded-lg border border-red-200 mt-4">
              <summary className="cursor-pointer font-medium text-red-800">
                Error Details
              </summary>
              <pre className="mt-2 text-sm text-red-700 overflow-auto">
                {error.stack}
              </pre>
            </details>
            <button
              onClick={retry}
              className="mt-4 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
              🔄 Retry
            </button>
          </div>
        )}
      >
        {children}
      </ErrorBoundary>
    )
  }
  
  return (
    <ErrorBoundary
      fallback={({ retry }) => (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>We're sorry, but something unexpected happened. Please try refreshing the page.</p>
          <button
            onClick={retry}
            className="mt-4 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}

// Performance monitoring for development
const logPerformance = () => {
  if (import.meta.env.DEV && 'performance' in window) {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        
        console.group('🚀 Performance Metrics')
        console.log('📊 DOM Content Loaded:', `${perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart}ms`)
        console.log('🎨 First Paint:', `${perfData.loadEventEnd - perfData.fetchStart}ms`)
        console.log('⚡ Total Load Time:', `${perfData.loadEventEnd - perfData.navigationStart}ms`)
        
        // Log largest contentful paint if available
        if ('PerformanceObserver' in window) {
          new PerformanceObserver((list) => {
            const entries = list.getEntries()
            const lastEntry = entries[entries.length - 1]
            console.log('🎯 Largest Contentful Paint:', `${lastEntry.startTime}ms`)
          }).observe({ entryTypes: ['largest-contentful-paint'] })
        }
        
        console.groupEnd()
      }, 0)
    })
  }
}

// Initialize performance monitoring
logPerformance()

// Setup theme detection and persistence
const initializeTheme = () => {
  const savedTheme = localStorage.getItem('claude-clone-theme')
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  
  const theme = savedTheme || (prefersDark ? 'dark' : 'light')
  
  document.documentElement.classList.toggle('dark', theme === 'dark')
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('claude-clone-theme')) {
      document.documentElement.classList.toggle('dark', e.matches)
    }
  })
}

// Initialize theme
initializeTheme()

// Setup global error handling
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error)
  
  // Report to error tracking service in production
  if (import.meta.env.PROD) {
    // reportError(event.error)
  }
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason)
  
  // Report to error tracking service in production
  if (import.meta.env.PROD) {
    // reportError(event.reason)
  }
})

// Setup development tools
if (import.meta.env.DEV) {
  // Add development helpers to window
  window.__CLAUDE_CLONE_DEV__ = {
    queryClient,
    clearCache: () => queryClient.clear(),
    invalidateQueries: (key?: string) => 
      key ? queryClient.invalidateQueries(key) : queryClient.invalidateQueries(),
    version: import.meta.env.VITE_APP_VERSION || 'dev',
  }
  
  console.log('🔧 Development mode enabled')
  console.log('🛠️ Dev tools available at window.__CLAUDE_CLONE_DEV__')
}

// Main App component with all providers
const AppWithProviders: React.FC = () => {
  return (
    <DevErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
          
          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'rgb(var(--color-background))',
                color: 'rgb(var(--color-foreground))',
                border: '1px solid rgb(var(--color-border))',
                boxShadow: 'var(--shadow-lg)',
              },
              success: {
                iconTheme: {
                  primary: 'rgb(var(--color-accent))',
                  secondary: 'white',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: 'white',
                },
                duration: 6000,
              },
            }}
          />
          
          {/* React Query Devtools (development only) */}
          {import.meta.env.DEV && (
            <ReactQueryDevtools
              initialIsOpen={false}
              position="bottom-right"
              toggleButtonProps={{
                style: {
                  position: 'fixed',
                  bottom: '20px',
                  right: '20px',
                  zIndex: 99999,
                  backgroundColor: 'rgb(var(--color-primary))',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  fontSize: '12px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-lg)',
                  transition: 'all 0.2s ease',
                },
              }}
            />
          )}
        </BrowserRouter>
      </QueryClientProvider>
    </DevErrorBoundary>
  )
}

// Get the root element
const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found. Make sure you have a <div id="root"></div> in your HTML.')
}

// Create root and render app
const root = ReactDOM.createRoot(rootElement)

// Render the app
root.render(
  <React.StrictMode>
    <AppWithProviders />
  </React.StrictMode>
)

// Register service worker for PWA capabilities
if (import.meta.env.PROD) {
  registerSW({
    onSuccess: () => {
      console.log('✅ Service worker registered successfully')
    },
    onUpdate: () => {
      console.log('🔄 New service worker available')
      // Could show update notification here
    },
    onError: (error) => {
      console.error('❌ Service worker registration failed:', error)
    },
  })
}

// Initialize analytics in production
if (import.meta.env.PROD && import.meta.env.VITE_GA_MEASUREMENT_ID) {
  // initAnalytics(import.meta.env.VITE_GA_MEASUREMENT_ID)
}

// Hot Module Replacement for development
if (import.meta.hot) {
  import.meta.hot.accept()
}

// Cleanup function for development
if (import.meta.env.DEV) {
  window.addEventListener('beforeunload', () => {
    console.log('🧹 Cleaning up development resources')
  })
}

// Export for testing
export { queryClient }