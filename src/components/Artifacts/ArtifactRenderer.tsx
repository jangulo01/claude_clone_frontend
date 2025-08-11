import React, { useState, useEffect } from 'react';
import { Code, Eye, Download, Copy, ExternalLink, Edit3, Maximize2, X } from 'lucide-react';
import { CodeEditor } from './CodeEditor';
import { HTMLPreview } from './HTMLPreview';
import { ReactPreview } from './ReactPreview';

export interface Artifact {
  id: string;
  type: 'code' | 'html' | 'react' | 'markdown' | 'svg' | 'mermaid';
  title: string;
  content: string;
  language?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ArtifactRendererProps {
  artifact: Artifact;
  onUpdate?: (updatedArtifact: Artifact) => void;
  onDelete?: (artifactId: string) => void;
  className?: string;
  showControls?: boolean;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const ArtifactRenderer: React.FC<ArtifactRendererProps> = ({
  artifact,
  onUpdate,
  onDelete,
  className = '',
  showControls = true,
  fullscreen = false,
  onToggleFullscreen
}) => {
  const [viewMode, setViewMode] = useState<'preview' | 'code' | 'split'>('preview');
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(artifact.content);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    setEditContent(artifact.content);
  }, [artifact.content]);

  const handleSave = () => {
    if (onUpdate) {
      onUpdate({
        ...artifact,
        content: editContent,
        updatedAt: new Date()
      });
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditContent(artifact.content);
    setIsEditing(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([artifact.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${artifact.title}.${getFileExtension(artifact.type, artifact.language)}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getFileExtension = (type: string, language?: string): string => {
    switch (type) {
      case 'html': return 'html';
      case 'react': return 'jsx';
      case 'markdown': return 'md';
      case 'svg': return 'svg';
      case 'mermaid': return 'mmd';
      case 'code':
        switch (language) {
          case 'javascript': return 'js';
          case 'typescript': return 'ts';
          case 'python': return 'py';
          case 'css': return 'css';
          case 'json': return 'json';
          default: return 'txt';
        }
      default: return 'txt';
    }
  };

  const renderPreview = () => {
    switch (artifact.type) {
      case 'html':
        return <HTMLPreview content={artifact.content} />;
      case 'react':
        return <ReactPreview content={artifact.content} />;
      case 'svg':
        return (
          <div className="p-4 bg-white rounded-lg border flex items-center justify-center min-h-[200px]">
            <div dangerouslySetInnerHTML={{ __html: artifact.content }} />
          </div>
        );
      case 'markdown':
        return (
          <div className="p-4 bg-white rounded-lg border prose max-w-none">
            <div dangerouslySetInnerHTML={{ 
              __html: artifact.content.replace(/\n/g, '<br/>') 
            }} />
          </div>
        );
      case 'mermaid':
        return (
          <div className="p-4 bg-white rounded-lg border">
            <div className="mermaid">
              {artifact.content}
            </div>
          </div>
        );
      case 'code':
      default:
        return (
          <CodeEditor
            value={artifact.content}
            language={artifact.language || 'javascript'}
            readOnly={true}
            height="400px"
          />
        );
    }
  };

  const canPreview = ['html', 'react', 'svg', 'markdown', 'mermaid'].includes(artifact.type);

  return (
    <div className={`
      bg-white rounded-lg border shadow-sm
      ${fullscreen ? 'fixed inset-4 z-50 overflow-hidden' : ''}
      ${className}
    `}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gray-50 rounded-t-lg">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {artifact.type === 'code' && <Code size={18} className="text-blue-600" />}
            {artifact.type === 'html' && <Eye size={18} className="text-green-600" />}
            {artifact.type === 'react' && <Code size={18} className="text-blue-500" />}
            {artifact.type === 'svg' && <Code size={18} className="text-purple-600" />}
            {artifact.type === 'markdown' && <Edit3 size={18} className="text-gray-600" />}
            
            <div>
              <h3 className="font-medium text-gray-900">{artifact.title}</h3>
              {artifact.description && (
                <p className="text-sm text-gray-500">{artifact.description}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-1 ml-4">
            <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded-full">
              {artifact.type}
            </span>
            {artifact.language && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                {artifact.language}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showControls && (
            <>
              {/* View Mode Toggles */}
              {canPreview && (
                <div className="flex bg-gray-200 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('preview')}
                    className={`px-3 py-1 text-sm rounded ${
                      viewMode === 'preview' 
                        ? 'bg-white shadow-sm text-gray-900' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    onClick={() => setViewMode('code')}
                    className={`px-3 py-1 text-sm rounded ${
                      viewMode === 'code' 
                        ? 'bg-white shadow-sm text-gray-900' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Code size={14} />
                  </button>
                  <button
                    onClick={() => setViewMode('split')}
                    className={`px-3 py-1 text-sm rounded ${
                      viewMode === 'split' 
                        ? 'bg-white shadow-sm text-gray-900' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Split
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={handleCopy}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Copiar código"
                >
                  <Copy size={16} />
                </button>
                
                <button
                  onClick={handleDownload}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Descargar archivo"
                >
                  <Download size={16} />
                </button>

                {onUpdate && (
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className={`p-2 rounded-lg transition-colors ${
                      isEditing
                        ? 'text-blue-600 bg-blue-100'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                    title="Editar"
                  >
                    <Edit3 size={16} />
                  </button>
                )}

                {onToggleFullscreen && (
                  <button
                    onClick={onToggleFullscreen}
                    className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    title={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                  >
                    {fullscreen ? <X size={16} /> : <Maximize2 size={16} />}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Copy Success Toast */}
      {copySuccess && (
        <div className="absolute top-16 right-4 bg-green-500 text-white px-3 py-2 rounded-lg text-sm z-10">
          ¡Copiado al portapapeles!
        </div>
      )}

      {/* Content */}
      <div className={`${fullscreen ? 'h-full overflow-hidden' : ''}`}>
        {isEditing ? (
          <div className="h-full flex flex-col">
            <div className="flex-1">
              <CodeEditor
                value={editContent}
                onChange={setEditContent}
                language={artifact.language || 'javascript'}
                height={fullscreen ? '100%' : '400px'}
              />
            </div>
            <div className="flex items-center justify-end gap-2 p-4 border-t bg-gray-50">
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Guardar
              </button>
            </div>
          </div>
        ) : (
          <>
            {viewMode === 'preview' && canPreview && renderPreview()}
            
            {viewMode === 'code' && (
              <CodeEditor
                value={artifact.content}
                language={artifact.language || 'javascript'}
                readOnly={true}
                height={fullscreen ? '100%' : '400px'}
              />
            )}
            
            {viewMode === 'split' && canPreview && (
              <div className="grid grid-cols-2 gap-4 p-4" style={{ height: fullscreen ? 'calc(100% - 80px)' : '400px' }}>
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 border-b">
                    Código
                  </div>
                  <CodeEditor
                    value={artifact.content}
                    language={artifact.language || 'javascript'}
                    readOnly={true}
                    height="100%"
                  />
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 border-b">
                    Vista previa
                  </div>
                  <div className="h-full overflow-auto">
                    {renderPreview()}
                  </div>
                </div>
              </div>
            )}
            
            {!canPreview && (
              <CodeEditor
                value={artifact.content}
                language={artifact.language || 'javascript'}
                readOnly={true}
                height={fullscreen ? '100%' : '400px'}
              />
            )}
          </>
        )}
      </div>

      {/* Footer with metadata */}
      {showControls && !fullscreen && (
        <div className="px-4 py-2 border-t bg-gray-50 text-xs text-gray-500 flex items-center justify-between">
          <div>
            Creado: {artifact.createdAt.toLocaleDateString('es-ES')}
            {artifact.updatedAt !== artifact.createdAt && (
              <span className="ml-3">
                Actualizado: {artifact.updatedAt.toLocaleDateString('es-ES')}
              </span>
            )}
          </div>
          <div>
            {artifact.content.length} caracteres
          </div>
        </div>
      )}
    </div>
  );
};