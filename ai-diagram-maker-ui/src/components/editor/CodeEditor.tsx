"use client";

import { useRef, useEffect, useState } from 'react';
import { Code, Save, Copy } from "lucide-react";
import { Streamdown } from "streamdown";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import Editor, { type OnMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';
import {
  normalizeElementId,
  extractParentContext,
  findMatchingLine,
  findFuzzyMatch,
  findSingleLine,
  findCompleteBlock,
  calculateBlockRange,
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

  // Monaco Editor mount handler
  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setIsEditorReady(true);

    // Configure D2 language support
    monaco.languages.register({ id: 'd2' });

    // Simple tokenization for D2 syntax
    monaco.languages.setMonarchTokensProvider('d2', {
      tokenizer: {
        root: [
          // Comments
          [/#.*$/, 'comment'],
          // Strings
          [/"([^"\\]|\\.)*$/, 'string.invalid'],
          [/"/, 'string', '@string'],
          [/'([^'\\]|\\.)*$/, 'string.invalid'],
          [/'/, 'string', '@string_single'],
          // Connection arrows
          [/(<->|->|<-|--)/, 'keyword'],
          // Numbers
          [/\d+/, 'number'],
          // Braces and brackets
          [/[{}()\[\]]/, '@brackets'],
          // Key-value separator
          [/:/, 'delimiter'],
          // Identifiers
          [/[a-zA-Z_][\w]*/, 'identifier'],
        ],
        string: [
          [/[^\\"]+/, 'string'],
          [/\\./, 'string.escape'],
          [/"/, 'string', '@pop']
        ],
        string_single: [
          [/[^\\']+/, 'string'],
          [/\\./, 'string.escape'],
          [/'/, 'string', '@pop']
        ],
      }
    });

    // Set theme
    monaco.editor.defineTheme('d2-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6A9955' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'keyword', foreground: 'C586C0' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'identifier', foreground: '9CDCFE' },
      ],
      colors: {
        'editor.background': '#0f172a',
        'editor.foreground': '#4ade80',
      }
    });

    monaco.editor.setTheme('d2-dark');
  };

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
    if (!selectedDiagramId || !editorRef.current || !monacoRef.current || !editableD2Code || !isEditorReady) {
      return;
    }

    console.log('\n=== CODE EDITOR: Highlighting Started ===');
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const lines = editableD2Code.split('\n');

    console.log('🔍 Selected diagram ID:', selectedDiagramId);
    console.log('🔍 Is text selection:', isTextSelection);

    // Check if this is a composite ID (parent::text format)
    let parentContext: string | null = null;
    let textToMatch: string | null = null;
    let normalizedId = selectedDiagramId;
    let occurrenceIndex = 0; // For sequence diagrams with array notation like (Alice -> Bob)[1]

    if (selectedDiagramId.includes('::')) {
      // Parse composite ID: "User::id" -> parent="User", text="id"
      const parts = selectedDiagramId.split('::');
      parentContext = parts[0];
      textToMatch = parts[1];

      // Extract occurrence index from parent if it has array notation: (Alice -> Bob)[1]
      const arrayMatch = parentContext.match(/^(.+)\[(\d+)\]$/);
      if (arrayMatch) {
        normalizedId = arrayMatch[1]; // "Alice -> Bob" without [1]
        occurrenceIndex = parseInt(arrayMatch[2], 10); // Extract the index
        parentContext = arrayMatch[1]; // Update parentContext to remove array notation
        console.log('🔗 COMPOSITE ID WITH ARRAY INDEX DETECTED!');
        console.log('   └─ Parent:', parentContext);
        console.log('   └─ Occurrence index:', occurrenceIndex);
        console.log('   └─ Text to find:', textToMatch);
      } else {
        normalizedId = parts[0]; // Use parent as the main ID
        console.log('🔗 COMPOSITE ID DETECTED!');
        console.log('   └─ Parent:', parentContext);
        console.log('   └─ Text to find:', textToMatch);
      }
      console.log('   └─ Will search for "' + textToMatch + '" inside "' + parentContext + '" block');
    } else {
      // Extract occurrence index from single ID if it has array notation: (Alice -> Bob)[1]
      const arrayMatch = selectedDiagramId.match(/^(.+)\[(\d+)\]$/);
      if (arrayMatch) {
        normalizedId = normalizeElementId(arrayMatch[1]);
        occurrenceIndex = parseInt(arrayMatch[2], 10);
        console.log('🔍 Single ID with array index:', occurrenceIndex);
      } else {
        normalizedId = normalizeElementId(selectedDiagramId);
      }

      parentContext = extractParentContext(normalizedId);
      textToMatch = isTextSelection ? normalizedId : null;
      console.log('🔍 Single ID mode');
      console.log('   Normalized ID:', normalizedId);
      console.log('   Parent context:', parentContext);
      console.log('   Text to match:', textToMatch);
      console.log('   Occurrence index:', occurrenceIndex);

      // Check if this is an edge (contains ->)
      if (normalizedId.includes('->') || normalizedId.includes('<-') || normalizedId.includes('--')) {
        console.log('🔗 This appears to be an EDGE connection');
      }
    }

    // Try exact match first, with parent context and occurrence index
    let matchIndex = findMatchingLine(lines, normalizedId, textToMatch, parentContext, occurrenceIndex);

    // If no exact match, try fuzzy matching
    if (matchIndex === -1) {
      console.log('⚠️ No exact match, trying fuzzy match');
      matchIndex = findFuzzyMatch(lines, normalizedId, textToMatch, parentContext);
    }

    // If still no match, nothing to highlight
    if (matchIndex === -1) {
      console.log('❌ No match found for:', normalizedId);
      return;
    }

    console.log('✅ Match found at line:', matchIndex);

    // If text was clicked, highlight only that line; otherwise highlight the full block
    const { startLine, endLine } = isTextSelection
      ? findSingleLine(matchIndex)
      : findCompleteBlock(lines, matchIndex);
    const { start, end } = calculateBlockRange(lines, startLine, endLine);

    console.log('📍 Highlighting range:', { startLine, endLine, start, end });

    // Select and scroll to the range in Monaco Editor
    // Monaco uses 1-based line numbers
    const range = new monaco.Range(
      startLine + 1, // start line (1-based)
      1, // start column
      endLine + 1, // end line (1-based)
      lines[endLine]?.length + 1 || 1 // end column
    );

    // Set the selection
    editor.setSelection(range);
    // Scroll to the selection
    editor.revealRangeInCenter(range, monaco.editor.ScrollType.Smooth);

    console.log('=== CODE EDITOR: Highlighting Ended ===\n');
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
    <div className="bg-slate-900 rounded-lg h-full overflow-hidden relative flex flex-col">
      {/* Header with D2 language reference and save button */}
      <div className="bg-slate-800 px-3 py-2 flex items-center justify-between border-b border-border/20 relative z-[60]">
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

      {/* Streaming indicator */}
      {isStreamingD2 && (
        <Alert className="rounded-none border-0 bg-primary text-primary-foreground">
          <AlertDescription className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
            <span className="text-xs font-medium">Streaming D2 code...</span>
          </AlertDescription>
        </Alert>
      )}

      {/* Unsaved changes indicator */}
      {hasUnsavedChanges && !isStreamingD2 && (
        <Alert className="rounded-none border-0 bg-amber-600 text-amber-100">
          <AlertDescription className="text-xs font-medium">
            Unsaved changes - Click Save to compile and save
          </AlertDescription>
        </Alert>
      )}

      {/* Code Editor */}
      <div className="flex-1 relative overflow-hidden" ref={codeViewRef}>
        {isStreamingD2 ? (
          <div className="p-4 overflow-auto h-full">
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
            defaultLanguage="d2"
            language="d2"
            value={editableD2Code}
            onChange={(value) => onCodeChange(value || '')}
            onMount={handleEditorMount}
            theme="d2-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineHeight: 21.6,
              fontFamily: 'var(--font-mono)',
              tabSize: 2,
              insertSpaces: true,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 16, bottom: 16 },
              suggest: {
                showKeywords: true,
                showSnippets: true,
              },
              quickSuggestions: {
                other: true,
                comments: false,
                strings: false,
              },
            }}
          />
        )}
      </div>
    </div>
  );
};
