"use client";

import { useRef, useEffect } from 'react';
import { Code, Save, Copy } from "lucide-react";
import { Streamdown } from "streamdown";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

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
  selectedDiagramId
}: CodeEditorProps) => {
  const codeViewRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    if (!selectedDiagramId || !textareaRef.current || !editableD2Code) {
      return;
    } const textarea = textareaRef.current;
    const lines = editableD2Code.split('\n');

    // Normalize common SVG id patterns
    let normalizedId = selectedDiagramId
      .replace(/^node-/, '')
      .replace(/^edge-/, '')
      .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

    // If ID has parentheses like "(Decision -> End)", extract the content
    const parenMatch = normalizedId.match(/^\((.+)\)$/);
    if (parenMatch) {
      normalizedId = parenMatch[1];
    }

    const matchIndex = lines.findIndex((line, index) => {
      const trimmed = line.trimStart();

      // Direct node match
      const nodeMatch = (
        trimmed.startsWith(normalizedId + ' ') ||
        trimmed.startsWith(normalizedId + ':') ||
        trimmed.startsWith(normalizedId + ' {') ||
        trimmed.startsWith(normalizedId + '.') ||
        trimmed === normalizedId + ' {' ||
        trimmed === normalizedId + ':'
      );

      // Edge/connection match - handle various formats
      // Could be "StartNew -> Process", "A -> B:", "A->B", "StartNew -> Process: \"Begin\""
      const edgeMatch = (
        trimmed.includes(normalizedId) ||
        trimmed.startsWith(normalizedId + ':') ||
        // Also try without spaces around arrows
        trimmed.includes(normalizedId.replace(/ -> /g, '->').replace(/ <- /g, '<-').replace(/ -- /g, '--'))
      );

      // Match edge labels (text in quotes like "Begin", "Evaluate", "No")
      const labelMatch = normalizedId.length > 2 && (
        trimmed.includes('"' + normalizedId + '"') ||
        trimmed.includes("'" + normalizedId + "'") ||
        trimmed.includes(': "' + normalizedId) ||
        trimmed.includes(': \"' + normalizedId)
      );

      return nodeMatch || edgeMatch || labelMatch;
    });

    if (matchIndex === -1) {
      // Try fuzzy matching - find any line containing the id
      const fuzzyMatchIndex = lines.findIndex((line) => {
        const lower = line.toLowerCase();
        const idLower = normalizedId.toLowerCase();
        // Check for the id as plain text or within quotes
        return lower.includes(idLower) ||
          lower.includes('"' + idLower + '"') ||
          lower.includes("'" + idLower + "'");
      });

      if (fuzzyMatchIndex !== -1) {
        // Find the complete block for fuzzy match
        const { startLine, endLine } = findCompleteBlock(lines, fuzzyMatchIndex);

        let start = 0;
        for (let i = 0; i < startLine; i++) {
          start += lines[i].length + 1;
        }
        let end = start;
        for (let i = startLine; i <= endLine; i++) {
          end += lines[i].length + (i < endLine ? 1 : 0);
        }

        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start, end);
          const lineHeight = 21.6;
          const targetScroll = Math.max(0, startLine * lineHeight - textarea.clientHeight / 2);
          textarea.scrollTop = targetScroll;
        }, 100);
      }

      return;
    }

    // Find the complete block starting from matchIndex
    const { startLine, endLine } = findCompleteBlock(lines, matchIndex);

    let start = 0;
    for (let i = 0; i < startLine; i++) {
      start += lines[i].length + 1; // +1 for newline
    }
    let end = start;
    for (let i = startLine; i <= endLine; i++) {
      end += lines[i].length + (i < endLine ? 1 : 0); // +1 for newline except last line
    }

    // Focus and select the complete block with a slight delay to ensure visibility
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, end);

      // Approximate scroll positioning so the selected block is centered
      const lineHeight = 21.6; // px, based on line-height: 1.5 * 14.4px (text-sm)
      const targetScroll = Math.max(0, startLine * lineHeight - textarea.clientHeight / 2);
      textarea.scrollTop = targetScroll;
    }, 100);
  }, [selectedDiagramId, editableD2Code]);

  // Helper function to find the complete block (including opening { and closing })
  const findCompleteBlock = (lines: string[], startIndex: number): { startLine: number; endLine: number } => {
    let startLine = startIndex;
    let endLine = startIndex;

    // Check if the current line or next line has an opening brace
    const currentTrimmed = lines[startIndex].trimStart();
    const hasOpenBrace = currentTrimmed.includes('{');

    if (hasOpenBrace) {
      // Find the matching closing brace
      let braceCount = 0;
      let foundOpenBrace = false;

      for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i];

        // Count braces in this line
        for (const char of line) {
          if (char === '{') {
            braceCount++;
            foundOpenBrace = true;
          } else if (char === '}') {
            braceCount--;
          }
        }

        endLine = i;

        // When braceCount returns to 0 after finding an opening brace, we've found the closing brace
        if (foundOpenBrace && braceCount === 0) {
          break;
        }
      }
    } else {
      // No braces, just select the single line
      endLine = startIndex;
    }

    return { startLine, endLine };
  }; if (!currentD2Code && !streamingD2Code && !isStreamingD2) {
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
      {/* Add custom styles for textarea selection and blink animation */}
      <style jsx>{`
        textarea::selection {
          background-color: rgba(59, 130, 246, 0.5) !important;
          color: #fbbf24 !important;
        }
        textarea::-moz-selection {
          background-color: rgba(59, 130, 246, 0.5) !important;
          color: #fbbf24 !important;
        }
      `}</style>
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
      <div className="flex-1 relative overflow-auto" ref={codeViewRef}>
        {isStreamingD2 ? (
          <div className="p-4">
            <Streamdown
              parseIncompleteMarkdown={true}
              className="text-green-400 text-sm font-mono"
            >
              {`\`\`\`d2\n${streamingD2Code}`}
            </Streamdown>
          </div>
        ) : (
          <textarea
            value={editableD2Code}
            onChange={(e) => onCodeChange(e.target.value)}
            ref={textareaRef}
            className={`w-full h-full bg-transparent text-sm font-mono resize-none border-none outline-none p-4 placeholder:text-green-400/50 ${selectedDiagramId ? 'text-green-400' : 'text-green-400'
              }`}
            style={{
              minHeight: '100%',
              fontFamily: 'var(--font-mono)',
              lineHeight: '1.5',
              tabSize: 2
            }}
            placeholder="Enter your D2 code here..."
            spellCheck={false}
          />
        )}
      </div>
    </div>
  );
};
