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
import {
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
  EDITOR_OPTIONS,
  EDITOR_FEATURES,
  EDITOR_THEME_NAMES,
  UI_COLORS,
  getEditorBackgroundColor,
  getMonacoThemeName,
} from '@/lib/constants/editor-theme';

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
  // Track last highlighted range and diagramId to avoid unnecessary selection/focus
  const lastHighlightRef = useRef<{ start: number, end: number } | null>(null);
  const lastDiagramIdRef = useRef<string | null>(null);
  // Track if user has focused or edited the editor since last highlight
  const userInteractedRef = useRef(false);
  // Track decoration IDs for range highlighting borders
  const decorationsRef = useRef<string[]>([]);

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
    monaco.editor.defineTheme(EDITOR_THEME_NAMES.dark, {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: DARK_THEME_COLORS.foreground.replace('#', '') },
      ],
      colors: {
        'editor.background': DARK_THEME_COLORS.background,
        'editor.foreground': DARK_THEME_COLORS.foreground,
        'editor.lineHighlightBackground': DARK_THEME_COLORS.lineHighlight,
        'editor.lineHighlightBorder': DARK_THEME_COLORS.lineHighlightBorder,
        'editor.selectionBackground': DARK_THEME_COLORS.selection,
        'editor.selectionHighlightBackground': DARK_THEME_COLORS.selectionHighlight,
        'editor.inactiveSelectionBackground': DARK_THEME_COLORS.inactiveSelection,
        'editor.rangeHighlightBackground': DARK_THEME_COLORS.rangeHighlight,
        'editorCursor.foreground': DARK_THEME_COLORS.cursor,
        'editorLineNumber.foreground': DARK_THEME_COLORS.lineNumber,
        'editorLineNumber.activeForeground': DARK_THEME_COLORS.activeLineNumber,
        'scrollbarSlider.background': DARK_THEME_COLORS.scrollbar + '80', // 50% opacity
        'scrollbarSlider.hoverBackground': DARK_THEME_COLORS.scrollbarHover + 'CC', // 80% opacity
        'scrollbarSlider.activeBackground': DARK_THEME_COLORS.scrollbarHover,
      }
    });

    // Define custom D2 light theme (for light mode)
    monaco.editor.defineTheme(EDITOR_THEME_NAMES.light, {
      base: 'vs',
      inherit: true,
      rules: [
        { token: '', foreground: LIGHT_THEME_COLORS.foreground.replace('#', '') },
      ],
      colors: {
        'editor.background': LIGHT_THEME_COLORS.background,
        'editor.foreground': LIGHT_THEME_COLORS.foreground,
        'editor.lineHighlightBackground': LIGHT_THEME_COLORS.lineHighlight,
        'editor.lineHighlightBorder': LIGHT_THEME_COLORS.lineHighlightBorder,
        'editor.selectionBackground': LIGHT_THEME_COLORS.selection,
        'editor.selectionHighlightBackground': LIGHT_THEME_COLORS.selectionHighlight,
        'editor.inactiveSelectionBackground': LIGHT_THEME_COLORS.inactiveSelection,
        'editor.rangeHighlightBackground': LIGHT_THEME_COLORS.rangeHighlight,
        'editorCursor.foreground': LIGHT_THEME_COLORS.cursor,
        'editorLineNumber.foreground': LIGHT_THEME_COLORS.lineNumber,
        'editorLineNumber.activeForeground': LIGHT_THEME_COLORS.activeLineNumber,
        'scrollbarSlider.background': LIGHT_THEME_COLORS.scrollbar + '80', // 50% opacity
        'scrollbarSlider.hoverBackground': LIGHT_THEME_COLORS.scrollbarHover + 'CC', // 80% opacity
        'scrollbarSlider.activeBackground': LIGHT_THEME_COLORS.scrollbarHover,
      }
    });

    // Set theme based on current theme
    monaco.editor.setTheme(getMonacoThemeName(theme as 'light' | 'dark'));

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
    
    if (monacoRef.current && editorRef.current && isEditorReady) {
      const targetTheme = getMonacoThemeName(themeToApply as 'light' | 'dark');
      monacoRef.current.editor.setTheme(targetTheme);
      
      // Force Monaco to repaint background
      editorRef.current.layout();
      
      // Force update the editor options to ensure background color is applied
      editorRef.current.updateOptions({});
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
      // Clear decorations if no selection
      if (editorRef.current && decorationsRef.current.length > 0) {
        decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
      }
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
      
      // Add decorations with border and background for range highlight
      const themeToApply = currentTheme || theme;
      const backgroundColor = themeToApply === 'light' 
        ? LIGHT_THEME_COLORS.rangeHighlight 
        : DARK_THEME_COLORS.rangeHighlight;
      
      // Remove old decorations and add new ones for top, middle, and bottom lines
      const newDecorations = [];
      
      // Single line selection
      if (startLineNumber === endLineNumber) {
        newDecorations.push({
          range: new monacoRef.current!.Range(startLineNumber, 1, endLineNumber, lines[endLine]?.length + 1 || 1),
          options: {
            isWholeLine: true,
            className: 'range-highlight-single',
            // Override selection background with our range highlight color
            inlineClassName: 'range-highlight-bg',
          }
        });
      } else {
        // First line - top, left, right borders
        newDecorations.push({
          range: new monacoRef.current!.Range(startLineNumber, 1, startLineNumber, lines[startLine]?.length + 1 || 1),
          options: {
            isWholeLine: true,
            className: 'range-highlight-first',
            inlineClassName: 'range-highlight-bg',
          }
        });
        
        // Middle lines - left and right borders only
        if (endLineNumber - startLineNumber > 1) {
          for (let i = startLineNumber + 1; i < endLineNumber; i++) {
            newDecorations.push({
              range: new monacoRef.current!.Range(i, 1, i, lines[i - 1]?.length + 1 || 1),
              options: {
                isWholeLine: true,
                className: 'range-highlight-middle',
                inlineClassName: 'range-highlight-bg',
              }
            });
          }
        }
        
        // Last line - bottom, left, right borders
        newDecorations.push({
          range: new monacoRef.current!.Range(endLineNumber, 1, endLineNumber, lines[endLine]?.length + 1 || 1),
          options: {
            isWholeLine: true,
            className: 'range-highlight-last',
            inlineClassName: 'range-highlight-bg',
          }
        });
      }
      
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
      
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

  const borderColor = (currentTheme || theme) === 'light' 
    ? LIGHT_THEME_COLORS.rangeHighlightBorder 
    : DARK_THEME_COLORS.rangeHighlightBorder;
  
  const rangeBackgroundColor = (currentTheme || theme) === 'light'
    ? LIGHT_THEME_COLORS.rangeHighlight
    : DARK_THEME_COLORS.rangeHighlight;

  return (
    <>
      <style>{`
        /* Background color for range highlights - fill entire line height */
        .range-highlight-bg {
          background-color: ${rangeBackgroundColor} !important;
        }
        
        /* Single line highlight - all borders with rounded corners */
        .range-highlight-single {
          background-color: ${rangeBackgroundColor} !important;
          border: 1px solid ${borderColor} !important;
          border-radius: 4px !important;
          box-sizing: border-box !important;
        }
        
        /* First line of multi-line selection - top, left, right borders */
        .range-highlight-first {
          background-color: ${rangeBackgroundColor} !important;
          border-top: 1px solid ${borderColor} !important;
          border-left: 1px solid ${borderColor} !important;
          border-right: 1px solid ${borderColor} !important;
          border-top-left-radius: 4px !important;
          border-top-right-radius: 4px !important;
          box-sizing: border-box !important;
        }
        
        /* Middle lines - left and right borders only */
        .range-highlight-middle {
          background-color: ${rangeBackgroundColor} !important;
          border-left: 1px solid ${borderColor} !important;
          border-right: 1px solid ${borderColor} !important;
          box-sizing: border-box !important;
        }
        
        /* Last line - bottom, left, right borders */
        .range-highlight-last {
          background-color: ${rangeBackgroundColor} !important;
          border-bottom: 1px solid ${borderColor} !important;
          border-left: 1px solid ${borderColor} !important;
          border-right: 1px solid ${borderColor} !important;
          border-bottom-left-radius: 4px !important;
          border-bottom-right-radius: 4px !important;
          box-sizing: border-box !important;
        }
      `}</style>
      <div
        className="rounded-lg h-full overflow-hidden relative flex flex-col"
        style={{ backgroundColor: getEditorBackgroundColor((currentTheme || theme) as 'light' | 'dark') }}
      >
      {/* Header with D2 language reference and save button */}
      <div
        className={
          (currentTheme || theme) === 'light'
            ? `flex items-center justify-between relative z-[60] px-3 py-2 ${UI_COLORS.light.headerBackground} border ${UI_COLORS.light.headerBorder} rounded-t-lg`
            : `${UI_COLORS.dark.headerBackground} px-3 py-2 flex items-center justify-between border-b border-border/20 relative z-[60]`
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
            className={`h-7 w-7 ${(currentTheme || theme) === 'light' ? UI_COLORS.light.buttonHover : UI_COLORS.dark.buttonHover}`}
            title="Copy D2 Code"
          >
            <Copy className={`w-4 h-4 ${copySuccess
              ? (currentTheme || theme) === 'light' ? UI_COLORS.light.copyIconSuccess : UI_COLORS.dark.copyIconSuccess
              : (currentTheme || theme) === 'light'
                ? `${UI_COLORS.light.copyIconDefault} ${UI_COLORS.light.copyIconHover}`
                : `${UI_COLORS.dark.copyIconDefault} ${UI_COLORS.dark.copyIconHover}`
            }`} />
          </Button>
        </div>
      </div>


      {/* Divider line under header (only for light theme) */}
      {(currentTheme || theme) === 'light' && (
        <div className={`h-px w-full ${UI_COLORS.light.dividerBackground}`} style={{ margin: 0 }} />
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
          <div
            className="p-4 overflow-auto h-full"
            ref={codeViewRef}
            style={{
              color: (currentTheme || theme) === 'light'
                ? LIGHT_THEME_COLORS.foreground
                : DARK_THEME_COLORS.foreground
            }}
          >
            <Streamdown
              parseIncompleteMarkdown={true}
              className="text-sm font-mono"
            >
              {`\`\`\`d2\n${streamingD2Code}`}
            </Streamdown>
          </div>
        ) : (
          <Editor
            height="100%"
            defaultLanguage="plaintext"
            language="plaintext"
            theme={getMonacoThemeName((currentTheme || theme) as 'light' | 'dark')}
            value={editableD2Code}
            onChange={(value) => onCodeChange(value || '')}
            onMount={handleEditorDidMount}
            options={{
              fontSize: EDITOR_OPTIONS.fontSize,
              fontFamily: EDITOR_OPTIONS.fontFamily,
              lineHeight: EDITOR_OPTIONS.lineHeight,
              tabSize: EDITOR_OPTIONS.tabSize,
              insertSpaces: true,
              minimap: { enabled: EDITOR_FEATURES.minimap },
              scrollBeyondLastLine: EDITOR_FEATURES.scrollBeyondLastLine,
              wordWrap: EDITOR_FEATURES.wordWrap ? 'on' : 'off',
              wrappingIndent: 'indent',
              automaticLayout: true,
              renderWhitespace: EDITOR_FEATURES.renderWhitespace as 'none' | 'boundary' | 'selection' | 'trailing' | 'all',
              scrollbar: {
                vertical: 'auto',
                horizontal: 'auto',
                verticalScrollbarSize: EDITOR_OPTIONS.scrollbarSize,
                horizontalScrollbarSize: EDITOR_OPTIONS.scrollbarSize,
              },
              overviewRulerLanes: EDITOR_FEATURES.overviewRulerLanes,
              // Completely disable all hover and tooltip features
              hover: {
                enabled: false,
                delay: EDITOR_OPTIONS.hoverDelay,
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
              contextmenu: EDITOR_FEATURES.contextMenu,
              links: EDITOR_FEATURES.links,
              colorDecorators: EDITOR_FEATURES.colorDecorators,
              codeLens: EDITOR_FEATURES.codeLens,
              // Disable inline hints
              inlineSuggest: {
                enabled: false,
              },
            }}
          />
        )}
      </div>
    </div>
    </>
  );
};
