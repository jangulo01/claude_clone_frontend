import React, { useRef, useEffect } from 'react';
import * as monaco from 'monaco-editor';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  readOnly?: boolean;
  height?: string;
  theme?: 'vs' | 'vs-dark' | 'hc-black';
  fontSize?: number;
  lineNumbers?: 'on' | 'off' | 'relative' | 'interval';
  minimap?: boolean;
  wordWrap?: 'on' | 'off' | 'wordWrapColumn' | 'bounded';
  className?: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  language = 'javascript',
  readOnly = false,
  height = '400px',
  theme = 'vs',
  fontSize = 14,
  lineNumbers = 'on',
  minimap = true,
  wordWrap = 'on',
  className = ''
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    // Configuración de Monaco Editor
    const editor = monaco.editor.create(editorRef.current, {
      value,
      language,
      theme,
      readOnly,
      fontSize,
      lineNumbers,
      minimap: { enabled: minimap },
      wordWrap,
      automaticLayout: true,
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: true,
      renderLineHighlight: 'line',
      selectOnLineNumbers: true,
      roundedSelection: false,
      renderIndentGuides: true,
      colorDecorators: true,
      codeLens: true,
      folding: true,
      foldingHighlight: true,
      showFoldingControls: 'mouseover',
      matchBrackets: 'always',
      glyphMargin: true,
      contextmenu: true,
      mouseWheelZoom: true,
      multiCursorModifier: 'ctrlCmd',
      accessibilitySupport: 'auto',
      quickSuggestions: {
        other: true,
        comments: true,
        strings: true
      },
      parameterHints: { enabled: true },
      autoClosingBrackets: 'always',
      autoClosingQuotes: 'always',
      autoSurround: 'languageDefined',
      copyWithSyntaxHighlighting: true,
      emptySelectionClipboard: false,
      links: true,
      find: {
        addExtraSpaceOnTop: false,
        autoFindInSelection: 'never',
        seedSearchStringFromSelection: 'always'
      },
      hover: { enabled: true },
      lightbulb: { enabled: true },
      occurrencesHighlight: true,
      renameOnType: false,
      selectionHighlight: true,
      semanticHighlighting: true,
      showUnused: true,
      unusualLineTerminators: 'prompt',
      useShadowDOM: true
    });

    monacoRef.current = editor;

    // Listener para cambios
    if (onChange && !readOnly) {
      const disposable = editor.onDidChangeModelContent(() => {
        onChange(editor.getValue());
      });

      return () => {
        disposable.dispose();
        editor.dispose();
      };
    }

    return () => {
      editor.dispose();
    };
  }, []);

  // Actualizar valor cuando cambie la prop
  useEffect(() => {
    if (monacoRef.current && monacoRef.current.getValue() !== value) {
      monacoRef.current.setValue(value);
    }
  }, [value]);

  // Actualizar idioma cuando cambie
  useEffect(() => {
    if (monacoRef.current) {
      const model = monacoRef.current.getModel();
      if (model) {
        monaco.editor.setModelLanguage(model, language);
      }
    }
  }, [language]);

  // Actualizar tema cuando cambie
  useEffect(() => {
    monaco.editor.setTheme(theme);
  }, [theme]);

  // Actualizar readOnly cuando cambie
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.updateOptions({ readOnly });
    }
  }, [readOnly]);

  // Configurar idiomas y temas adicionales
  useEffect(() => {
    // Configurar temas personalizados
    monaco.editor.defineTheme('claude-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6a737d', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'd73a49', fontStyle: 'bold' },
        { token: 'string', foreground: '032f62' },
        { token: 'number', foreground: '005cc5' },
        { token: 'type', foreground: '6f42c1' },
        { token: 'class', foreground: '6f42c1' },
        { token: 'function', foreground: '6f42c1' },
        { token: 'variable', foreground: 'e36209' }
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#24292e',
        'editor.lineHighlightBackground': '#f6f8fa',
        'editor.selectionBackground': '#0366d625',
        'editor.inactiveSelectionBackground': '#0366d610'
      }
    });

    monaco.editor.defineTheme('claude-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6a737d', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'f97583', fontStyle: 'bold' },
        { token: 'string', foreground: '9ecbff' },
        { token: 'number', foreground: '79b8ff' },
        { token: 'type', foreground: 'b392f0' },
        { token: 'class', foreground: 'b392f0' },
        { token: 'function', foreground: 'b392f0' },
        { token: 'variable', foreground: 'ffab70' }
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#c9d1d9',
        'editor.lineHighlightBackground': '#161b22',
        'editor.selectionBackground': '#0366d625',
        'editor.inactiveSelectionBackground': '#0366d610'
      }
    });

    // Configurar validación TypeScript/JavaScript
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      noSuggestionDiagnostics: false
    });

    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ES2020,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.CommonJS,
      allowJs: true,
      typeRoots: ['node_modules/@types']
    });

    // Configurar CSS
    monaco.languages.css.cssDefaults.setOptions({
      validate: true,
      lint: {
        compatibleVendorPrefixes: 'ignore',
        vendorPrefix: 'warning',
        duplicateProperties: 'warning',
        emptyRulesets: 'warning',
        importStatement: 'ignore',
        boxModel: 'ignore',
        universalSelector: 'ignore',
        zeroUnits: 'ignore',
        fontFaceProperties: 'warning',
        hexColorLength: 'error',
        argumentsInColorFunction: 'error',
        unknownProperties: 'warning',
        ieHack: 'ignore',
        unknownVendorSpecificProperties: 'ignore',
        propertyIgnoredDueToDisplay: 'warning',
        important: 'ignore',
        float: 'ignore',
        idSelector: 'ignore'
      }
    });

    // Configurar HTML
    monaco.languages.html.htmlDefaults.setOptions({
      validate: true,
      autoClosingTags: true,
      autoCreateQuotes: true,
      autoIndent: true
    });

    // Agregar snippets personalizados para React
    monaco.languages.registerCompletionItemProvider('javascript', {
      provideCompletionItems: (model, position) => {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn
        };

        const suggestions = [
          {
            label: 'rfc',
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: [
              'import React from \'react\';',
              '',
              'const ${1:ComponentName} = () => {',
              '  return (',
              '    <div>',
              '      ${2:// Component content}',
              '    </div>',
              '  );',
              '};',
              '',
              'export default ${1:ComponentName};'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            documentation: 'React Functional Component',
            range
          },
          {
            label: 'usestate',
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:initialValue});',
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            documentation: 'useState Hook',
            range
          },
          {
            label: 'useeffect',
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: [
              'useEffect(() => {',
              '  ${1:// Effect logic}',
              '  return () => {',
              '    ${2:// Cleanup}',
              '  };',
              '}, [${3:dependencies}]);'
            ].join('\n'),
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            documentation: 'useEffect Hook',
            range
          }
        ];

        return { suggestions };
      }
    });

  }, []);

  // Métodos públicos
  const focus = () => {
    monacoRef.current?.focus();
  };

  const getSelectedText = () => {
    return monacoRef.current?.getModel()?.getValueInRange(
      monacoRef.current.getSelection() || new monaco.Range(1, 1, 1, 1)
    ) || '';
  };

  const insertText = (text: string) => {
    if (monacoRef.current) {
      const selection = monacoRef.current.getSelection();
      const range = new monaco.Range(
        selection?.startLineNumber || 1,
        selection?.startColumn || 1,
        selection?.endLineNumber || 1,
        selection?.endColumn || 1
      );
      monacoRef.current.executeEdits('insertText', [{
        range,
        text,
        forceMoveMarkers: true
      }]);
    }
  };

  const formatCode = () => {
    monacoRef.current?.trigger('anyString', 'editor.action.formatDocument', {});
  };

  return (
    <div className={`code-editor-container ${className}`}>
      <div 
        ref={editorRef} 
        style={{ height }}
        className="border border-gray-300 rounded-lg overflow-hidden"
      />
      
      {/* Toolbar flotante para acciones rápidas */}
      {!readOnly && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={formatCode}
            className="px-2 py-1 bg-gray-800 text-white text-xs rounded hover:bg-gray-700 transition-colors"
            title="Formatear código (Shift+Alt+F)"
          >
            Format
          </button>
        </div>
      )}
      
      <style jsx>{`
        .code-editor-container {
          position: relative;
        }
        
        .code-editor-container:hover .absolute {
          opacity: 1;
        }
        
        /* Personalizar scrollbars */
        .monaco-editor .scrollbar .slider {
          border-radius: 4px;
        }
        
        /* Mejorar contraste en modo claro */
        .monaco-editor.vs .current-line {
          border: 1px solid #e1e4e8;
        }
        
        /* Suavizar transiciones */
        .monaco-editor .cursor {
          transition: all 0.1s ease;
        }
        
        /* Mejorar highlighting */
        .monaco-editor .selected-text {
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
};