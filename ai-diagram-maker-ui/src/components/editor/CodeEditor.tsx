"use client";

import { useRef, useEffect, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';

import { Code, Save, Copy } from "lucide-react";
import { Streamdown } from "streamdown";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Editor, { OnMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';
import {
  normalizeElementId,
  extractParentContext,
  findMatchingLine,
  findFuzzyMatch,
  findSingleLine,
  findCompleteBlock
} from '@/lib/code-highlighting';

interface CodeEditorProps {
  currentD2Code: string;
  editableD2Code: string;
  streamingD2Code: string;
  isStreamingD2: boolean;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  copySuccess: boolean;
  onCodeChange: (newCode: string) => void;
  onSave: () => void;
  onCopy: () => void;
  // Optional: when set, the editor will highlight the corresponding
  // D2 code line for the selected diagram element when in code mode
  selectedDiagramId?: string | null;
  // Optional: indicates if the selection was from clicking text (single line) vs shape (full block)
  isTextSelection?: boolean;
}
// Utility to get background color based on theme


export const CodeEditor = ({
  currentD2Code,
  editableD2Code,
  streamingD2Code,
  isStreamingD2,
  hasUnsavedChanges,
  isSaving,
  copySuccess,
  onCodeChange,
  onSave,
  onCopy,
  selectedDiagramId,
  isTextSelection = false
}: CodeEditorProps) => {
  const codeViewRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof Monaco | null>(null);
  const [isEditorReady, setIsEditorReady] = useState(false);
  const { theme } = useTheme();
  const [currentTheme, setCurrentTheme] = useState(theme);
  
  // RAJA: Debug theme changes
  console.log('RAJA: CodeEditor render - theme:', theme, 'currentTheme:', currentTheme);
  // Track last highlighted range and diagramId to avoid unnecessary selection/focus
  const lastHighlightRef = useRef<{ start: number, end: number } | null>(null);
  const lastDiagramIdRef = useRef<string | null>(null);
  // Track if user has focused or edited the editor since last highlight
  const userInteractedRef = useRef(false);

  function getEditorBackground(theme: string) {
    return theme === 'light' ? '#fff' : '#0f172a';
  }
  // Handle Monaco Editor mount
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    // Listen for user interaction to prevent highlight override
    editor.onDidFocusEditorText(() => {
      userInteractedRef.current = true;
    });
    editor.onDidChangeCursorSelection(() => {
      userInteractedRef.current = true;
    });
    editor.onDidChangeModelContent(() => {
      userInteractedRef.current = true;
    });
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Define custom D2 dark theme (for dark mode)
    monaco.editor.defineTheme('d2-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: '4ade80' }, // green-400
      ],
      colors: {
        'editor.background': '#0f172a', // slate-900
        'editor.foreground': '#4ade80', // green-400
        'editor.lineHighlightBackground': '#1e293b', // slate-800
        'editor.selectionBackground': '#334155', // slate-700
        'editorCursor.foreground': '#4ade80', // green-400
      }
    });

    // Define custom D2 light theme (for light mode)
    monaco.editor.defineTheme('d2-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: '', foreground: '166534' }, // green-700
      ],
      colors: {
        'editor.background': '#ffffff', // white
        'editor.foreground': '#166534', // green-700
        'editor.lineHighlightBackground': '#f1f5f9', // slate-100
        'editor.selectionBackground': '#bae6fd', // sky-200
        'editorCursor.foreground': '#166534', // green-700
      }
    });

    // Set theme based on current theme
    monaco.editor.setTheme(theme === 'light' ? 'd2-light' : 'd2-dark');

    // Completely disable hover providers to prevent tooltip blinking
    try {
      const hoverController = editor.getContribution('editor.contrib.hover') as { hideContentHover?: () => void; _hideWidgets?: () => void };
      if (hoverController) {
        // Permanently hide all hover content
        if (hoverController.hideContentHover) {
          hoverController.hideContentHover();
        }
        if (hoverController._hideWidgets) {
          hoverController._hideWidgets();
        }
      }

      // Listen to find widget state changes
      const originalTrigger = editor.trigger;
      editor.trigger = function (source: string, handlerId: string, payload: unknown) {
        // When find widget actions occur, suppress hover
        if (handlerId.includes('find') || handlerId.includes('Find')) {
          const hover = editor.getContribution('editor.contrib.hover') as { hideContentHover?: () => void };
          if (hover && hover.hideContentHover) {
            hover.hideContentHover();
          }
        }
        return originalTrigger.call(editor, source, handlerId, payload);
      };

      // Listen to all editor actions and close hover
      editor.onDidFocusEditorText(() => {
        const hover = editor.getContribution('editor.contrib.hover') as { hideContentHover?: () => void };
        if (hover && hover.hideContentHover) {
          hover.hideContentHover();
        }
      });

      editor.onDidBlurEditorText(() => {
        const hover = editor.getContribution('editor.contrib.hover') as { hideContentHover?: () => void };
        if (hover && hover.hideContentHover) {
          hover.hideContentHover();
        }
      });

      // Suppress hover on any keyboard input
      editor.onKeyDown(() => {
        const hover = editor.getContribution('editor.contrib.hover') as { hideContentHover?: () => void };
        if (hover && hover.hideContentHover) {
          hover.hideContentHover();
        }
      });
    } catch (error) {
      console.warn('Could not disable hover controller:', error);
    }

    setIsEditorReady(true);
  };

  // Listen for theme changes from ThemeToggle button
  useEffect(() => {
    const handleThemeChange = (e: CustomEvent<'light' | 'dark'>) => {
      console.log('RAJA: Received theme-changed event:', e.detail);
      setCurrentTheme(e.detail);
    };

    window.addEventListener('theme-changed' as any, handleThemeChange as any);
    return () => {
      window.removeEventListener('theme-changed' as any, handleThemeChange as any);
    };
  }, []);

  // Update Monaco theme when theme changes
  useEffect(() => {
    const themeToApply = currentTheme || theme;
    console.log('RAJA: Theme useEffect triggered - theme:', theme, 'currentTheme:', currentTheme, 'themeToApply:', themeToApply);
    console.log('RAJA: monacoRef.current exists:', !!monacoRef.current);
    console.log('RAJA: editorRef.current exists:', !!editorRef.current);
    console.log('RAJA: isEditorReady:', isEditorReady);
    
    if (monacoRef.current && editorRef.current && isEditorReady) {
      const targetTheme = themeToApply === 'light' ? 'd2-light' : 'd2-dark';
      console.log('RAJA: Setting Monaco theme to:', targetTheme);
      
      monacoRef.current.editor.setTheme(targetTheme);
      
      // Force Monaco to repaint background
      editorRef.current.layout();
      
      // Force update the editor options to ensure background color is applied
      editorRef.current.updateOptions({});
      
      console.log('RAJA: Monaco theme set successfully');
    } else {
      console.log('RAJA: Cannot set theme - refs or editor not ready');
    }
  }, [theme, currentTheme, isEditorReady]);

  // Auto-scroll to bottom when D2 code is streaming
  useEffect(() => {
    if (isStreamingD2) {
      setTimeout(() => {
        if (codeViewRef.current) {
          codeViewRef.current.scrollTop = codeViewRef.current.scrollHeight;
        }
      }, 50);
    }
  }, [streamingD2Code, isStreamingD2]);

  // When a diagram element is selected in code mode,
  // highlight the corresponding D2 code line.
  useEffect(() => {
    if (!selectedDiagramId || !editorRef.current || !editableD2Code || !isEditorReady) {
      return;
    }

    // If diagram selection changed, reset user interaction flag
    if (lastDiagramIdRef.current !== selectedDiagramId) {
      userInteractedRef.current = false;
    }

    // Only highlight if diagram selection actually changed or user hasn't interacted
    if (lastDiagramIdRef.current === selectedDiagramId && userInteractedRef.current) {
      return;
    }

    const editor = editorRef.current;
    const lines = editableD2Code.split('\n');

    let parentContext: string | null = null;
    let textToMatch: string | null = null;
    let normalizedId = selectedDiagramId;
    let occurrenceIndex = 0;

    if (selectedDiagramId.includes('::')) {
      const parts = selectedDiagramId.split('::');
      parentContext = parts[0];
      textToMatch = parts[1];
      const arrayMatch = parentContext.match(/^(.+)\[(\d+)\]$/);
      if (arrayMatch) {
        normalizedId = arrayMatch[1];
        occurrenceIndex = parseInt(arrayMatch[2], 10);
        parentContext = arrayMatch[1];
      } else {
        normalizedId = parts[0];
      }
    } else {
      const arrayMatch = selectedDiagramId.match(/^(.+)\[(\d+)\]$/);
      if (arrayMatch) {
        normalizedId = normalizeElementId(arrayMatch[1]);
        occurrenceIndex = parseInt(arrayMatch[2], 10);
      } else {
        normalizedId = normalizeElementId(selectedDiagramId);
      }
      parentContext = extractParentContext(normalizedId);
      textToMatch = isTextSelection ? normalizedId : null;
    }

    let matchIndex = findMatchingLine(lines, normalizedId, textToMatch, parentContext, occurrenceIndex);
    if (matchIndex === -1) {
      matchIndex = findFuzzyMatch(lines, normalizedId, textToMatch, parentContext);
    }
    if (matchIndex === -1) {
      return;
    }

    const { startLine, endLine } = isTextSelection
      ? findSingleLine(matchIndex)
      : findCompleteBlock(lines, matchIndex);
    const startLineNumber = startLine + 1;
    const endLineNumber = endLine + 1;

    // Only update selection if it actually changes
    const last = lastHighlightRef.current;
    if (!last || last.start !== startLineNumber || last.end !== endLineNumber) {
      const selection = new monacoRef.current!.Selection(
        startLineNumber,
        1,
        endLineNumber,
        lines[endLine]?.length + 1 || 1
      );
      editor.setSelection(selection);
      editor.revealLineInCenter(startLineNumber);
      lastHighlightRef.current = { start: startLineNumber, end: endLineNumber };
      lastDiagramIdRef.current = selectedDiagramId;
    }
  }, [selectedDiagramId, editableD2Code, isTextSelection, isEditorReady]);

  if (!currentD2Code && !streamingD2Code && !isStreamingD2) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <Code className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground">Start chatting to generate your diagram code</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg h-full overflow-hidden relative flex flex-col"
      style={{ backgroundColor: getEditorBackground(currentTheme || theme) }}
    >
      {/* Header with D2 language reference and save button */}
      <div
        className={
          (currentTheme || theme) === 'light'
            ? 'flex items-center justify-between relative z-[60] px-3 py-2 bg-white border border-slate-200 rounded-t-lg'
            : 'bg-slate-800 px-3 py-2 flex items-center justify-between border-b border-border/20 relative z-[60]'
        }
      >
        <div className="flex items-center space-x-3">
          <a
            href="https://d2lang.com/tour/hello-world/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:text-primary/80 hover:underline transition-colors"
            title="D2 Language Specification"
          >
            D2 Language Reference
          </a>
        </div>
        <div className="flex items-center space-x-2">
          {/* Save Button */}
          <Button
            onClick={onSave}
            disabled={!hasUnsavedChanges || isSaving}
            variant={hasUnsavedChanges && !isSaving ? "default" : "secondary"}
            size="sm"
            className="text-xs h-7"
            title={hasUnsavedChanges ? "Save changes and compile" : "No changes to save"}
          >
            <Save className="w-3 h-3 mr-1 pointer-events-none" />
            <span className="pointer-events-none">{isSaving ? "Compiling..." : "Save"}</span>
          </Button>

          {/* Copy button */}
          <Button
            onClick={onCopy}
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-slate-700"
            title="Copy D2 Code"
          >
            <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-400' : 'text-slate-300 hover:text-slate-100'}`} />
          </Button>
        </div>
      </div>


      {/* Divider line under header (only for light theme) */}
      {(currentTheme || theme) === 'light' && (
        <div className="h-px w-full bg-slate-200" style={{ margin: 0 }} />
      )}

      {/* Streaming indicator */}
      {isStreamingD2 && (
        <Alert className="rounded-none border-0 bg-primary text-primary-foreground">
          <AlertDescription className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
            <span className="text-xs font-medium">Streaming D2 code...</span>
          </AlertDescription>
        </Alert>
      )}



      {/* Code Editor */}
      <div className="flex-1 relative overflow-hidden">
        {isStreamingD2 ? (
          <div className="p-4 overflow-auto h-full" ref={codeViewRef}>
            <Streamdown
              parseIncompleteMarkdown={true}
              className="text-green-400 text-sm font-mono"
            >
              {`\`\`\`d2\n${streamingD2Code}`}
            </Streamdown>
          </div>
        ) : (
          <Editor
            height="100%"
            defaultLanguage="plaintext"
            language="plaintext"
            theme={(currentTheme || theme) === 'light' ? 'd2-light' : 'd2-dark'}
            value={editableD2Code}
            onChange={(value) => onCodeChange(value || '')}
            onMount={handleEditorDidMount}
            options={{
              fontSize: 14,
              fontFamily: 'var(--font-mono), "Courier New", monospace',
              lineHeight: 1.5,
              tabSize: 2,
              insertSpaces: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              wrappingIndent: 'indent',
              automaticLayout: true,
              renderWhitespace: 'selection',
              scrollbar: {
                vertical: 'auto',
                horizontal: 'auto',
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10,
              },
              overviewRulerLanes: 0,
              // Completely disable all hover and tooltip features
              hover: {
                enabled: false,
                delay: 10000,
                sticky: false,
              },
              // Disable all suggestions and hints
              quickSuggestions: false,
              suggestOnTriggerCharacters: false,
              acceptSuggestionOnCommitCharacter: false,
              acceptSuggestionOnEnter: 'off',
              wordBasedSuggestions: 'off',
              parameterHints: {
                enabled: false,
              },
              // Configure find widget
              find: {
                addExtraSpaceOnTop: false,
                autoFindInSelection: 'never',
                seedSearchStringFromSelection: 'never',
              },
              // Disable other popups
              contextmenu: true,
              links: false,
              colorDecorators: false,
              codeLens: false,
              // Disable inline hints
              inlineSuggest: {
                enabled: false,
              },
            }}
          />
        )}
      </div>
    </div>
  );
};
