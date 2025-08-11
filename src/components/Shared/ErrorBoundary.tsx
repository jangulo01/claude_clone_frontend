import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from './Button';

interface ErrorInfo {
  componentStack: string;
  errorBoundary?: string;
  errorBoundaryStack?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
  showDetails: boolean;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
  showReload?: boolean;
  showHome?: boolean;
  showReport?: boolean;
  level?: 'page' | 'section' | 'component';
  className?: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      showDetails: false
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: Date.now().toString(36) + Math.random().toString(36).substr(2)
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      errorInfo
    });

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Error Boundary Caught an Error');
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.groupEnd();
    }

    // Call onError callback if provided
    this.props.onError?.(error, errorInfo);

    // Log to external service in production
    if (process.env.NODE_ENV === 'production') {
      this.logErrorToService(error, errorInfo);
    }
  }

  logErrorToService = (error: Error, errorInfo: ErrorInfo) => {
    // Here you would integrate with your error logging service
    // Examples: Sentry, LogRocket, Bugsnag, etc.
    try {
      const errorData = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        errorId: this.state.errorId,
        level: this.props.level || 'component'
      };

      // Example: Send to your logging endpoint
      // fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(errorData)
      // });

      console.warn('Error logged:', errorData);
    } catch (loggingError) {
      console.error('Failed to log error:', loggingError);
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      showDetails: false
    });
  };

  handleCopyError = async () => {
    const { error, errorInfo, errorId } = this.state;
    const errorText = `
Error ID: ${errorId}
Message: ${error?.message}
Stack: ${error?.stack}
Component Stack: ${errorInfo?.componentStack}
URL: ${window.location.href}
Timestamp: ${new Date().toISOString()}
User Agent: ${navigator.userAgent}
    `.trim();

    try {
      await navigator.clipboard.writeText(errorText);
      // Show success message (you might want to add a toast notification here)
      console.log('Error details copied to clipboard');
    } catch (err) {
      console.error('Failed to copy error details:', err);
    }
  };

  handleReportBug = () => {
    const { error, errorId } = this.state;
    const subject = encodeURIComponent(`Error Report - ${error?.message}`);
    const body = encodeURIComponent(`
Error ID: ${errorId}
Message: ${error?.message}
URL: ${window.location.href}
Steps to reproduce:
1. 
2. 
3. 

Expected behavior:

Actual behavior:
${error?.message}
    `);
    
    // Open email client or redirect to bug report form
    window.open(`mailto:support@example.com?subject=${subject}&body=${body}`);
  };

  toggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  render() {
    const { 
      hasError, 
      error, 
      errorInfo, 
      errorId, 
      showDetails 
    } = this.state;

    const {
      children,
      fallback,
      showDetails: showDetailsDefault = true,
      showReload = true,
      showHome = true,
      showReport = true,
      level = 'component',
      className = ''
    } = this.props;

    if (hasError) {
      // Use custom fallback if provided
      if (fallback) {
        return <>{fallback}</>;
      }

      const levelConfig = {
        page: {
          title: 'Algo salió mal',
          description: 'Ha ocurrido un error inesperado en la página.',
          icon: <AlertTriangle size={48} className="text-red-500" />
        },
        section: {
          title: 'Error en esta sección',
          description: 'Esta sección no se puede cargar en este momento.',
          icon: <AlertTriangle size={32} className="text-red-500" />
        },
        component: {
          title: 'Error del componente',
          description: 'Este componente encontró un problema.',
          icon: <AlertTriangle size={24} className="text-red-500" />
        }
      };

      const config = levelConfig[level];

      return (
        <div className={`error-boundary bg-red-50 border border-red-200 rounded-lg p-6 ${className}`}>
          <div className="flex flex-col items-center text-center">
            {/* Icon */}
            <div className="mb-4">
              {config.icon}
            </div>

            {/* Title and Description */}
            <h2 className="text-lg font-semibold text-red-900 mb-2">
              {config.title}
            </h2>
            <p className="text-red-700 mb-4 max-w-md">
              {config.description}
            </p>

            {/* Error Message */}
            {error && (
              <div className="bg-red-100 border border-red-300 rounded-lg p-3 mb-4 max-w-full">
                <p className="text-sm text-red-800 font-mono break-all">
                  {error.message}
                </p>
              </div>
            )}

            {/* Error ID */}
            <p className="text-xs text-red-600 mb-4">
              Error ID: {errorId}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 justify-center mb-4">
              <Button
                variant="primary"
                size="sm"
                onClick={this.handleRetry}
                leftIcon={<RefreshCw size={16} />}
              >
                Reintentar
              </Button>

              {showReload && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={this.handleReload}
                  leftIcon={<RefreshCw size={16} />}
                >
                  Recargar página
                </Button>
              )}

              {showHome && level === 'page' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={this.handleGoHome}
                  leftIcon={<Home size={16} />}
                >
                  Ir al inicio
                </Button>
              )}
            </div>

            {/* Additional Actions */}
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={this.handleCopyError}
                className="text-xs text-red-600 hover:text-red-800 flex items-center gap-1 px-2 py-1 rounded hover:bg-red-100 transition-colors"
              >
                <Copy size={12} />
                Copiar detalles
              </button>

              {showReport && (
                <button
                  onClick={this.handleReportBug}
                  className="text-xs text-red-600 hover:text-red-800 flex items-center gap-1 px-2 py-1 rounded hover:bg-red-100 transition-colors"
                >
                  <Bug size={12} />
                  Reportar error
                </button>
              )}

              {showDetailsDefault && (
                <button
                  onClick={this.toggleDetails}
                  className="text-xs text-red-600 hover:text-red-800 flex items-center gap-1 px-2 py-1 rounded hover:bg-red-100 transition-colors"
                >
                  {showDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  {showDetails ? 'Ocultar' : 'Ver'} detalles
                </button>
              )}
            </div>

            {/* Error Details */}
            {showDetails && showDetailsDefault && (
              <div className="mt-4 w-full max-w-2xl">
                <div className="bg-red-100 border border-red-300 rounded-lg p-4 text-left">
                  <h4 className="font-medium text-red-900 mb-2 text-sm">
                    Detalles técnicos:
                  </h4>
                  
                  {error?.stack && (
                    <div className="mb-3">
                      <h5 className="text-xs font-medium text-red-800 mb-1">
                        Stack trace:
                      </h5>
                      <pre className="text-xs text-red-700 bg-red-50 p-2 rounded border overflow-x-auto font-mono">
                        {error.stack}
                      </pre>
                    </div>
                  )}

                  {errorInfo?.componentStack && (
                    <div>
                      <h5 className="text-xs font-medium text-red-800 mb-1">
                        Component stack:
                      </h5>
                      <pre className="text-xs text-red-700 bg-red-50 p-2 rounded border overflow-x-auto font-mono">
                        {errorInfo.componentStack}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return children;
  }
}

// HOC for wrapping components with error boundary
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );
  
  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}

// Hook for manually triggering error boundary (useful for async errors)
export function useErrorHandler() {
  return (error: Error, errorInfo?: Partial<ErrorInfo>) => {
    // This will trigger the nearest error boundary
    throw error;
  };
}