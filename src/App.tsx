import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useQuery } from 'react-query'

// Import components
import { Layout } from '@/components/Shared/Layout'
import { Loading } from '@/components/Shared/Loading'
import { ErrorBoundary } from '@/components/Shared/ErrorBoundary'

// Import hooks
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'

// Import services
import { authService } from '@/services/authService'

// Lazy load pages for code splitting
const ChatInterface = lazy(() => import('@/components/Chat/ChatInterface'))
const ConversationHistory = lazy(() => import('@/components/Chat/ConversationHistory'))
const ArtifactGallery = lazy(() => import('@/components/Artifacts/ArtifactGallery'))
const Settings = lazy(() => import('@/components/Settings/Settings'))
const Profile = lazy(() => import('@/components/Profile/Profile'))

// Import types
import type { User } from '@/types'

// Loading component for Suspense
const PageLoading: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Loading size="lg" text="Loading..." />
  </div>
)

// Error fallback component
const PageError: React.FC<{ error: Error; retry: () => void }> = ({ error, retry }) => (
  <div className="flex flex-col items-center justify-center min-h-screen p-6">
    <div className="text-center max-w-md">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Oops! Something went wrong
      </h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        We encountered an error while loading this page. Please try again.
      </p>
      <button
        onClick={retry}
        className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
      >
        Try Again
      </button>
    </div>
  </div>
)

// Protected route component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <PageLoading />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

// Public route component (redirect if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <PageLoading />
  }

  if (user) {
    return <Navigate to="/chat" replace />
  }

  return <>{children}</>
}

// Main App component
const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme()

  // Initialize user session
  const { data: user, isLoading: isLoadingUser } = useQuery<User | null>(
    'user',
    authService.getCurrentUser,
    {
      retry: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    }
  )

  // Show loading screen during initial load
  if (isLoadingUser) {
    return <PageLoading />
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <ErrorBoundary fallback={PageError}>
        <Routes>
          {/* Public routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Suspense fallback={<PageLoading />}>
                  <div className="min-h-screen flex items-center justify-center">
                    <div className="max-w-md w-full space-y-8 p-6">
                      <div className="text-center">
                        <h2 className="mt-6 text-3xl font-bold text-gray-900 dark:text-gray-100">
                          Welcome to Claude Clone
                        </h2>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          Sign in to start chatting with your AI assistant
                        </p>
                      </div>
                      {/* Login form would go here */}
                      <button
                        onClick={() => window.location.href = '/chat'}
                        className="w-full py-2 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                      >
                        Continue as Guest
                      </button>
                    </div>
                  </div>
                </Suspense>
              </PublicRoute>
            }
          />

          {/* Protected routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    {/* Default route - redirect to chat */}
                    <Route index element={<Navigate to="/chat" replace />} />

                    {/* Chat routes */}
                    <Route
                      path="chat"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <ChatInterface />
                        </Suspense>
                      }
                    />
                    <Route
                      path="chat/:conversationId"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <ChatInterface />
                        </Suspense>
                      }
                    />

                    {/* History routes */}
                    <Route
                      path="history"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <ConversationHistory />
                        </Suspense>
                      }
                    />

                    {/* Artifacts routes */}
                    <Route
                      path="artifacts"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <ArtifactGallery />
                        </Suspense>
                      }
                    />

                    {/* Settings routes */}
                    <Route
                      path="settings"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <Settings />
                        </Suspense>
                      }
                    />

                    {/* Profile routes */}
                    <Route
                      path="profile"
                      element={
                        <Suspense fallback={<PageLoading />}>
                          <Profile />
                        </Suspense>
                      }
                    />

                    {/* 404 route */}
                    <Route
                      path="*"
                      element={
                        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6">
                          <div className="text-center">
                            <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-700 mb-4">
                              404
                            </h1>
                            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                              Page Not Found
                            </h2>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                              The page you're looking for doesn't exist.
                            </p>
                            <button
                              onClick={() => window.history.back()}
                              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors mr-3"
                            >
                              Go Back
                            </button>
                            <button
                              onClick={() => window.location.href = '/chat'}
                              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                            >
                              Go to Chat
                            </button>
                          </div>
                        </div>
                      }
                    />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Catch-all route for unmatched paths */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ErrorBoundary>

      {/* Global keyboard shortcuts */}
      <div className="sr-only">
        <button
          aria-label="Toggle theme"
          onClick={toggleTheme}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'T') {
              e.preventDefault()
              toggleTheme()
            }
          }}
        />
      </div>

      {/* Development helpers */}
      {import.meta.env.DEV && (
        <div className="fixed bottom-4 left-4 z-50 bg-black/80 text-white text-xs px-2 py-1 rounded font-mono">
          {window.innerWidth}x{window.innerHeight} | {theme}
        </div>
      )}
    </div>
  )
}

export default App