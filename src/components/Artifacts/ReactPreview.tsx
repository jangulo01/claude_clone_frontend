import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, ExternalLink, Maximize2, AlertTriangle, Code } from 'lucide-react';
import * as Babel from '@babel/standalone';

interface ReactPreviewProps {
  content: string;
  className?: string;
  autoRefresh?: boolean;
  showControls?: boolean;
  onError?: (error: string) => void;
}

export const ReactPreview: React.FC<ReactPreviewProps> = ({
  content,
  className = '',
  autoRefresh = true,
  showControls = true,
  onError
}) => {
  const [compiledCode, setCompiledCode] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<Array<{
    type: 'log' | 'warn' | 'error' | 'info';
    message: string;
    timestamp: Date;
  }>>([]);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const compileReactCode = (code: string): string => {
    try {
      // Configurar Babel para JSX
      const result = Babel.transform(code, {
        presets: [
          ['react', { runtime: 'automatic' }],
          ['env', { targets: { browsers: ['last 2 versions'] } }]
        ],
        plugins: ['proposal-class-properties']
      });

      return result.code || '';
    } catch (error) {
      throw new Error(`Error de compilación: ${(error as Error).message}`);
    }
  };

  const generatePreviewHTML = (compiledCode: string): string => {
    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>React Preview</title>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
        body {
            margin: 0;
            padding: 20px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #fff;
        }
        
        * {
            box-sizing: border-box;
        }
        
        .error-boundary {
            padding: 20px;
            background-color: #fee;
            border: 1px solid #fcc;
            border-radius: 4px;
            color: #c33;
        }
        
        .error-boundary h3 {
            margin: 0 0 10px 0;
            color: #a00;
        }
        
        .error-boundary pre {
            background: #fff;
            padding: 10px;
            border-radius: 3px;
            overflow-x: auto;
            font-size: 12px;
        }
        
        /* Tailwind-like utilities */
        .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .flex { display: flex; }
        .flex-col { flex-direction: column; }
        .flex-row { flex-direction: row; }
        .items-center { align-items: center; }
        .items-start { align-items: flex-start; }
        .items-end { align-items: flex-end; }
        .justify-center { justify-content: center; }
        .justify-between { justify-content: space-between; }
        .justify-around { justify-content: space-around; }
        .gap-1 { gap: 0.25rem; }
        .gap-2 { gap: 0.5rem; }
        .gap-3 { gap: 0.75rem; }
        .gap-4 { gap: 1rem; }
        .p-1 { padding: 0.25rem; }
        .p-2 { padding: 0.5rem; }
        .p-3 { padding: 0.75rem; }
        .p-4 { padding: 1rem; }
        .p-6 { padding: 1.5rem; }
        .p-8 { padding: 2rem; }
        .m-1 { margin: 0.25rem; }
        .m-2 { margin: 0.5rem; }
        .m-3 { margin: 0.75rem; }
        .m-4 { margin: 1rem; }
        .mt-1 { margin-top: 0.25rem; }
        .mt-2 { margin-top: 0.5rem; }
        .mt-4 { margin-top: 1rem; }
        .mb-1 { margin-bottom: 0.25rem; }
        .mb-2 { margin-bottom: 0.5rem; }
        .mb-4 { margin-bottom: 1rem; }
        .ml-2 { margin-left: 0.5rem; }
        .mr-2 { margin-right: 0.5rem; }
        .w-full { width: 100%; }
        .w-1\/2 { width: 50%; }
        .w-1\/3 { width: 33.333333%; }
        .w-2\/3 { width: 66.666667%; }
        .h-full { height: 100%; }
        .h-screen { height: 100vh; }
        .min-h-screen { min-height: 100vh; }
        .bg-white { background-color: #ffffff; }
        .bg-gray-50 { background-color: #f9fafb; }
        .bg-gray-100 { background-color: #f3f4f6; }
        .bg-gray-200 { background-color: #e5e7eb; }
        .bg-blue-50 { background-color: #eff6ff; }
        .bg-blue-100 { background-color: #dbeafe; }
        .bg-blue-500 { background-color: #3b82f6; }
        .bg-blue-600 { background-color: #2563eb; }
        .bg-green-50 { background-color: #f0fdf4; }
        .bg-green-100 { background-color: #dcfce7; }
        .bg-green-500 { background-color: #22c55e; }
        .bg-red-50 { background-color: #fef2f2; }
        .bg-red-100 { background-color: #fee2e2; }
        .bg-red-500 { background-color: #ef4444; }
        .text-white { color: #ffffff; }
        .text-black { color: #000000; }
        .text-gray-500 { color: #6b7280; }
        .text-gray-600 { color: #4b5563; }
        .text-gray-700 { color: #374151; }
        .text-gray-800 { color: #1f2937; }
        .text-gray-900 { color: #111827; }
        .text-blue-500 { color: #3b82f6; }
        .text-blue-600 { color: #2563eb; }
        .text-green-500 { color: #22c55e; }
        .text-red-500 { color: #ef4444; }
        .text-sm { font-size: 0.875rem; }
        .text-base { font-size: 1rem; }
        .text-lg { font-size: 1.125rem; }
        .text-xl { font-size: 1.25rem; }
        .text-2xl { font-size: 1.5rem; }
        .font-medium { font-weight: 500; }
        .font-semibold { font-weight: 600; }
        .font-bold { font-weight: 700; }
        .rounded { border-radius: 0.25rem; }
        .rounded-md { border-radius: 0.375rem; }
        .rounded-lg { border-radius: 0.5rem; }
        .rounded-xl { border-radius: 0.75rem; }
        .border { border-width: 1px; border-color: #d1d5db; }
        .border-gray-200 { border-color: #e5e7eb; }
        .border-gray-300 { border-color: #d1d5db; }
        .shadow { box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1); }
        .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
        .cursor-pointer { cursor: pointer; }
        .hover\\:bg-gray-50:hover { background-color: #f9fafb; }
        .hover\\:bg-blue-600:hover { background-color: #2563eb; }
        .transition { transition-property: all; transition-duration: 150ms; }
        .grid { display: grid; }
        .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
        .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .col-span-2 { grid-column: span 2 / span 2; }
        .hidden { display: none; }
        .block { display: block; }
        .inline-block { display: inline-block; }
        .fixed { position: fixed; }
        .relative { position: relative; }
        .absolute { position: absolute; }
        .top-0 { top: 0; }
        .right-0 { right: 0; }
        .bottom-0 { bottom: 0; }
        .left-0 { left: 0; }
        .z-10 { z-index: 10; }
        .z-50 { z-index: 50; }
        .overflow-hidden { overflow: hidden; }
        .overflow-auto { overflow: auto; }
        .select-none { user-select: none; }
        
        @media (max-width: 640px) {
            .sm\\:grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
            .sm\\:p-4 { padding: 1rem; }
            .sm\\:text-sm { font-size: 0.875rem; }
        }
        
        @media (max-width: 768px) {
            .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .md\\:p-6 { padding: 1.5rem; }
        }
        
        @media (max-width: 1024px) {
            .lg\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            .lg\\:p-8 { padding: 2rem; }
        }
    </style>
</head>
<body>
    <div id="root"></div>
    
    <script>
        // Error boundary component
        class ErrorBoundary extends React.Component {
            constructor(props) {
                super(props);
                this.state = { hasError: false, error: null, errorInfo: null };
            }
            
            static getDerivedStateFromError(error) {
                return { hasError: true };
            }
            
            componentDidCatch(error, errorInfo) {
                this.setState({
                    error: error,
                    errorInfo: errorInfo
                });
                
                parent.postMessage({
                    type: 'error',
                    message: error.message,
                    stack: error.stack
                }, '*');
            }
            
            render() {
                if (this.state.hasError) {
                    return React.createElement('div', {
                        className: 'error-boundary'
                    }, [
                        React.createElement('h3', { key: 'title' }, 'Error en el componente React'),
                        React.createElement('p', { key: 'message' }, this.state.error && this.state.error.toString()),
                        React.createElement('pre', { key: 'stack' }, this.state.errorInfo.componentStack)
                    ]);
                }
                
                return this.props.children;
            }
        }
        
        // Console intercept
        const originalConsole = { ...console };
        ['log', 'warn', 'error', 'info'].forEach(method => {
            console[method] = function(...args) {
                originalConsole[method](...args);
                parent.postMessage({
                    type: 'console',
                    method,
                    args: args.map(arg => {
                        try {
                            return typeof arg === 'object' ? JSON.stringify(arg) : String(arg);
                        } catch {
                            return '[Object]';
                        }
                    })
                }, '*');
            };
        });
        
        // Global error handler
        window.addEventListener('error', function(e) {
            console.error('Global error:', e.error);
            parent.postMessage({
                type: 'error',
                message: e.error?.message || 'Unknown error',
                stack: e.error?.stack
            }, '*');
        });
        
        // Render function
        function renderComponent() {
            try {
                ${compiledCode}
                
                // Find the component to render
                let ComponentToRender;
                
                if (typeof App !== 'undefined') {
                    ComponentToRender = App;
                } else if (typeof Component !== 'undefined') {
                    ComponentToRender = Component;
                } else {
                    // Look for any function that returns JSX
                    const globalKeys = Object.keys(window);
                    for (let key of globalKeys) {
                        if (typeof window[key] === 'function' && key[0] === key[0].toUpperCase()) {
                            try {
                                const result = window[key]();
                                if (result && typeof result === 'object' && result.type) {
                                    ComponentToRender = window[key];
                                    break;
                                }
                            } catch (e) {
                                // Continue searching
                            }
                        }
                    }
                }
                
                if (!ComponentToRender) {
                    throw new Error('No se encontró un componente válido para renderizar. Asegúrate de exportar un componente llamado App, Component, o con el primer caracter en mayúscula.');
                }
                
                const root = ReactDOM.createRoot(document.getElementById('root'));
                root.render(
                    React.createElement(ErrorBoundary, null,
                        React.createElement(ComponentToRender)
                    )
                );
                
                parent.postMessage({ type: 'loaded' }, '*');
                
            } catch (error) {
                console.error('Render error:', error);
                
                const root = ReactDOM.createRoot(document.getElementById('root'));
                root.render(
                    React.createElement('div', {
                        className: 'error-boundary'
                    }, [
                        React.createElement('h3', { key: 'title' }, 'Error al renderizar el componente'),
                        React.createElement('p', { key: 'message' }, error.message),
                        React.createElement('pre', { key: 'stack' }, error.stack)
                    ])
                );
                
                parent.postMessage({
                    type: 'error',
                    message: error.message,
                    stack: error.stack
                }, '*');
            }
        }
        
        // Wait for React to load then render
        if (typeof React !== 'undefined' && typeof ReactDOM !== 'undefined') {
            renderComponent();
        } else {
            window.addEventListener('load', renderComponent);
        }
    </script>
</body>
</html>`;
  };

  const refreshPreview = async () => {
    setIsLoading(true);
    setError(null);
    setConsoleOutput([]);

    try {
      const compiled = compileReactCode(content);
      setCompiledCode(compiled);
      
      if (iframeRef.current) {
        const html = generatePreviewHTML(compiled);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        
        iframeRef.current.src = url;
        
        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
      }
    } catch (error) {
      const errorMessage = (error as Error).message;
      setError(errorMessage);
      setIsLoading(false);
      onError?.(errorMessage);
    }
  };

  const openInNewWindow = () => {
    if (compiledCode) {
      const html = generatePreviewHTML(compiledCode);
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(html);
        newWindow.document.close();
      }
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  useEffect(() => {
    if (autoRefresh) {
      refreshPreview();
    }
  }, [content, autoRefresh]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source === iframeRef.current?.contentWindow) {
        switch (event.data.type) {
          case 'loaded':
            setIsLoading(false);
            break;
          case 'error':
            setError(event.data.message);
            setIsLoading(false);
            onError?.(event.data.message);
            break;
          case 'console':
            setConsoleOutput(prev => [...prev, {
              type: event.data.method,
              message: event.data.args.join(' '),
              timestamp: new Date()
            }]);
            break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError]);

  return (
    <div className={`
      react-preview bg-white rounded-lg border overflow-hidden
      ${isFullscreen ? 'fixed inset-4 z-50' : ''}
      ${className}
    `}>
      {/* Controls */}
      {showControls && (
        <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
          <div className="flex items-center gap-2">
            <Code size={16} className="text-blue-600" />
            <span className="text-sm font-medium text-gray-700">
              React Preview
            </span>
            {isLoading && (
              <div className="flex items-center gap-2 text-blue-600">
                <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                <span className="text-xs">Compilando...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle size={16} />
                <span className="text-xs">Error de compilación</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={refreshPreview}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Recompilar y actualizar"
            >
              <RefreshCw size={16} />
            </button>
            
            <button
              onClick={openInNewWindow}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Abrir en nueva ventana"
              disabled={!compiledCode}
            >
              <ExternalLink size={16} />
            </button>
            
            <button
              onClick={toggleFullscreen}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Pantalla completa"
            >
              <Maximize2 size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-medium text-red-800 mb-1">
                Error de compilación
              </h4>
              <pre className="text-xs text-red-700 bg-red-100 p-2 rounded overflow-x-auto">
                {error}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Preview Frame */}
      <div className={`
        relative bg-white
        ${isFullscreen ? 'h-full' : 'h-96'}
      `}>
        <iframe
          ref={iframeRef}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms"
          title="React Preview"
          style={{ background: 'white' }}
        />
        
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
            <div className="flex items-center gap-3 text-gray-600">
              <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full"></div>
              <span className="text-sm">Compilando React...</span>
            </div>
          </div>
        )}
      </div>

      {/* Console Output */}
      {consoleOutput.length > 0 && showControls && (
        <div className="border-t bg-gray-900 text-white text-xs max-h-32 overflow-y-auto">
          <div className="p-2 bg-gray-800 border-b border-gray-700">
            <span className="font-medium">Consola</span>
            <button
              onClick={() => setConsoleOutput([])}
              className="float-right text-gray-400 hover:text-white"
            >
              Limpiar
            </button>
          </div>
          <div className="p-2 space-y-1">
            {consoleOutput.map((log, index) => (
              <div key={index} className={`
                ${log.type === 'error' ? 'text-red-400' : ''}
                ${log.type === 'warn' ? 'text-yellow-400' : ''}
                ${log.type === 'info' ? 'text-blue-400' : ''}
                ${log.type === 'log' ? 'text-gray-300' : ''}
              `}>
                <span className="text-gray-500 mr-2">
                  {log.timestamp.toLocaleTimeString()}
                </span>
                <span className="uppercase text-xs mr-2 opacity-75">
                  {log.type}
                </span>
                <span>{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      {showControls && !isFullscreen && (
        <div className="px-3 py-2 bg-gray-50 border-t text-xs text-gray-500 flex items-center justify-between">
          <span>
            React 18 • Babel • JSX
          </span>
          <span>
            {content.length} caracteres
          </span>
        </div>
      )}
    </div>
  );
};