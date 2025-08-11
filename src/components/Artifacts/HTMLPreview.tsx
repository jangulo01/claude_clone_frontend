import React, { useRef, useEffect, useState } from 'react';
import { RefreshCw, ExternalLink, Maximize2, AlertTriangle } from 'lucide-react';

interface HTMLPreviewProps {
  content: string;
  className?: string;
  autoRefresh?: boolean;
  showControls?: boolean;
  sandbox?: string[];
  onError?: (error: string) => void;
}

export const HTMLPreview: React.FC<HTMLPreviewProps> = ({
  content,
  className = '',
  autoRefresh = true,
  showControls = true,
  sandbox = ['allow-scripts', 'allow-same-origin', 'allow-forms', 'allow-popups'],
  onError
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const processedContent = React.useMemo(() => {
    // Detectar si es HTML completo o fragmento
    const isCompleteHTML = content.trim().toLowerCase().startsWith('<!doctype') || 
                          content.trim().toLowerCase().startsWith('<html');

    if (isCompleteHTML) {
      return content;
    }

    // Crear HTML completo para fragmentos
    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview</title>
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
        
        img {
            max-width: 100%;
            height: auto;
        }
        
        pre {
            background: #f5f5f5;
            padding: 1rem;
            border-radius: 4px;
            overflow-x: auto;
        }
        
        code {
            background: #f5f5f5;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }
        
        blockquote {
            border-left: 4px solid #ddd;
            margin: 0;
            padding-left: 1rem;
            color: #666;
        }
        
        table {
            border-collapse: collapse;
            width: 100%;
            margin: 1rem 0;
        }
        
        th, td {
            border: 1px solid #ddd;
            padding: 0.5rem;
            text-align: left;
        }
        
        th {
            background-color: #f5f5f5;
            font-weight: bold;
        }
        
        /* Utility classes */
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 1rem;
        }
        
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        
        .mt-1 { margin-top: 0.25rem; }
        .mt-2 { margin-top: 0.5rem; }
        .mt-3 { margin-top: 0.75rem; }
        .mt-4 { margin-top: 1rem; }
        
        .mb-1 { margin-bottom: 0.25rem; }
        .mb-2 { margin-bottom: 0.5rem; }
        .mb-3 { margin-bottom: 0.75rem; }
        .mb-4 { margin-bottom: 1rem; }
        
        .p-1 { padding: 0.25rem; }
        .p-2 { padding: 0.5rem; }
        .p-3 { padding: 0.75rem; }
        .p-4 { padding: 1rem; }
        
        .rounded { border-radius: 0.25rem; }
        .shadow { box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12); }
        
        .bg-primary { background-color: #007bff; color: white; }
        .bg-secondary { background-color: #6c757d; color: white; }
        .bg-success { background-color: #28a745; color: white; }
        .bg-danger { background-color: #dc3545; color: white; }
        .bg-warning { background-color: #ffc107; color: black; }
        .bg-info { background-color: #17a2b8; color: white; }
        .bg-light { background-color: #f8f9fa; color: black; }
        .bg-dark { background-color: #343a40; color: white; }
        
        .btn {
            display: inline-block;
            padding: 0.5rem 1rem;
            margin: 0.25rem;
            border: none;
            border-radius: 0.25rem;
            text-decoration: none;
            cursor: pointer;
            transition: all 0.2s;
        }
        
        .btn:hover {
            opacity: 0.8;
            transform: translateY(-1px);
        }
        
        .btn-primary { background-color: #007bff; color: white; }
        .btn-secondary { background-color: #6c757d; color: white; }
        .btn-success { background-color: #28a745; color: white; }
        .btn-danger { background-color: #dc3545; color: white; }
        
        .form-control {
            width: 100%;
            padding: 0.5rem;
            border: 1px solid #ddd;
            border-radius: 0.25rem;
            margin-bottom: 1rem;
        }
        
        .form-control:focus {
            outline: none;
            border-color: #007bff;
            box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
        }
        
        .alert {
            padding: 1rem;
            margin: 1rem 0;
            border-radius: 0.25rem;
            border: 1px solid transparent;
        }
        
        .alert-info {
            color: #0c5460;
            background-color: #d1ecf1;
            border-color: #bee5eb;
        }
        
        .alert-success {
            color: #155724;
            background-color: #d4edda;
            border-color: #c3e6cb;
        }
        
        .alert-warning {
            color: #856404;
            background-color: #fff3cd;
            border-color: #ffeaa7;
        }
        
        .alert-danger {
            color: #721c24;
            background-color: #f8d7da;
            border-color: #f5c6cb;
        }
        
        .grid {
            display: grid;
            gap: 1rem;
        }
        
        .grid-2 { grid-template-columns: repeat(2, 1fr); }
        .grid-3 { grid-template-columns: repeat(3, 1fr); }
        .grid-4 { grid-template-columns: repeat(4, 1fr); }
        
        .flex {
            display: flex;
            gap: 1rem;
        }
        
        .flex-center {
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .flex-between {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        
        @media (max-width: 768px) {
            .grid-2, .grid-3, .grid-4 {
                grid-template-columns: 1fr;
            }
            
            .flex {
                flex-direction: column;
            }
        }
    </style>
</head>
<body>
    ${content}
    
    <script>
        // Prevenir navegación
        document.addEventListener('click', function(e) {
            if (e.target.tagName === 'A' && e.target.href) {
                e.preventDefault();
                console.log('Navigation prevented to:', e.target.href);
            }
        });
        
        // Manejo de errores
        window.addEventListener('error', function(e) {
            console.error('Preview error:', e.error);
            parent.postMessage({
                type: 'error',
                message: e.error?.message || 'Unknown error'
            }, '*');
        });
        
        // Comunicar que está listo
        window.addEventListener('load', function() {
            parent.postMessage({
                type: 'loaded'
            }, '*');
        });
        
        // Console intercept
        const originalConsole = { ...console };
        ['log', 'warn', 'error', 'info'].forEach(method => {
            console[method] = function(...args) {
                originalConsole[method](...args);
                parent.postMessage({
                    type: 'console',
                    method,
                    args: args.map(arg => typeof arg === 'object' ? JSON.stringify(arg) : String(arg))
                }, '*');
            };
        });
    </script>
</body>
</html>`;
  }, [content]);

  const refreshPreview = () => {
    if (iframeRef.current) {
      setIsLoading(true);
      setError(null);
      
      const blob = new Blob([processedContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      iframeRef.current.src = url;
      
      // Cleanup previous URL
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    }
  };

  const openInNewWindow = () => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(processedContent);
      newWindow.document.close();
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  useEffect(() => {
    if (autoRefresh) {
      refreshPreview();
    }
  }, [processedContent, autoRefresh]);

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
            console[event.data.method as keyof Console](...event.data.args);
            break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError]);

  return (
    <div className={`
      html-preview bg-white rounded-lg border overflow-hidden
      ${isFullscreen ? 'fixed inset-4 z-50' : ''}
      ${className}
    `}>
      {/* Controls */}
      {showControls && (
        <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">
              Vista previa HTML
            </span>
            {isLoading && (
              <div className="flex items-center gap-2 text-blue-600">
                <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                <span className="text-xs">Cargando...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle size={16} />
                <span className="text-xs">Error en preview</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={refreshPreview}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Actualizar preview"
            >
              <RefreshCw size={16} />
            </button>
            
            <button
              onClick={openInNewWindow}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Abrir en nueva ventana"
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
            <div>
              <h4 className="text-sm font-medium text-red-800 mb-1">
                Error en el preview
              </h4>
              <p className="text-sm text-red-700">{error}</p>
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
          sandbox={sandbox.join(' ')}
          title="HTML Preview"
          style={{
            background: 'white'
          }}
        />
        
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
            <div className="flex items-center gap-3 text-gray-600">
              <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full"></div>
              <span className="text-sm">Cargando preview...</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {showControls && !isFullscreen && (
        <div className="px-3 py-2 bg-gray-50 border-t text-xs text-gray-500 flex items-center justify-between">
          <span>
            Modo sandbox: {sandbox.join(', ')}
          </span>
          <span>
            {processedContent.length} caracteres
          </span>
        </div>
      )}
    </div>
  );
};