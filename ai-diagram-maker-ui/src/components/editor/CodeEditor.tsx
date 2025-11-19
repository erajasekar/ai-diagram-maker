"use client";

import { useRef, useEffect, useState } from 'react';
import { Code, Save, Copy, MousePointer2 } from "lucide-react";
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
  // Selector mode - when true, clicking diagram elements will highlight code
  selectorMode?: boolean;
  onSelectorModeChange?: (enabled: boolean) => void;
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
  selectorMode = false,
  onSelectorModeChange
}: CodeEditorProps) => {
  const codeViewRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [localSelectorMode, setLocalSelectorMode] = useState(false);

  // Use local state if no external control is provided
  const isSelectorMode = onSelectorModeChange ? selectorMode : localSelectorMode;
  const toggleSelectorMode = () => {
    const newMode = !isSelectorMode;
    if (onSelectorModeChange) {
      onSelectorModeChange(newMode);
    } else {
      setLocalSelectorMode(newMode);
    }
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

  // When a diagram element is selected and selector mode is active,
  // highlight the corresponding D2 code line.
  useEffect(() => {
    console.log('Highlight effect triggered - selectedDiagramId:', selectedDiagramId, 'isSelectorMode:', isSelectorMode);

    if (!selectedDiagramId || !isSelectorMode || !textareaRef.current || !editableD2Code) {
      if (selectedDiagramId) {
        console.log('Highlight blocked - selectorMode:', isSelectorMode, 'textarea:', !!textareaRef.current, 'code:', !!editableD2Code);
      }
      return;
    }

    const textarea = textareaRef.current;
    const lines = editableD2Code.split('\n');

    // Normalize common SVG id patterns (e.g. node-StartNew -> StartNew)
    const normalizedId = selectedDiagramId.replace(/^node-/, '').replace(/^edge-/, '');
    console.log('Normalized ID:', selectedDiagramId, '->', normalizedId);

    const matchIndex = lines.findIndex((line, index) => {
      const trimmed = line.trimStart();
      const matches = (
        trimmed.startsWith(normalizedId + ' ') ||
        trimmed.startsWith(normalizedId + ':') ||
        trimmed.startsWith(normalizedId + ' {') ||
        trimmed.startsWith(normalizedId + '.') ||
        trimmed === normalizedId + ' {' ||
        trimmed === normalizedId + ':' ||
        // Handle edges
        trimmed.includes(normalizedId + ' ->') ||
        trimmed.includes(normalizedId + '->') ||
        trimmed.includes('-> ' + normalizedId) ||
        trimmed.includes('->' + normalizedId)
      );
      if (matches) {
        console.log('Match found at line', index, ':', line);
      }
      return matches;
    });

    if (matchIndex === -1) {
      console.log('Could not find match for:', normalizedId, 'in code');
      console.log('First 10 lines:', lines.slice(0, 10));
      return;
    }

    console.log('Highlighting line', matchIndex, ':', lines[matchIndex]);

    let start = 0;
    for (let i = 0; i < matchIndex; i++) {
      start += lines[i].length + 1; // +1 for newline
    }
    const end = start + lines[matchIndex].length;

    // Focus and select the line with a slight delay to ensure visibility
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, end);

      // Approximate scroll positioning so the selected line is centered
      const lineHeight = 21.6; // px, based on line-height: 1.5 * 14.4px (text-sm)
      const targetScroll = Math.max(0, matchIndex * lineHeight - textarea.clientHeight / 2);
      textarea.scrollTop = targetScroll;

      // Add a brief blink effect by toggling a class
      textarea.classList.add('highlight-blink');
      setTimeout(() => {
        textarea.classList.remove('highlight-blink');
      }, 1500);
    }, 100);
  }, [selectedDiagramId, editableD2Code, isSelectorMode]);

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
        @keyframes highlight-pulse {
          0%, 100% {
            background-color: transparent;
          }
          50% {
            background-color: rgba(59, 130, 246, 0.2);
          }
        }
        textarea.highlight-blink {
          animation: highlight-pulse 0.5s ease-in-out 3;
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
          {/* Element Selector Button */}
          <Button
            onClick={toggleSelectorMode}
            variant={isSelectorMode ? "default" : "ghost"}
            size="sm"
            className={`text-xs h-7 ${isSelectorMode ? 'bg-blue-600 hover:bg-blue-700' : 'hover:bg-slate-700'}`}
            title={isSelectorMode ? "Selector active - Click diagram elements to highlight code" : "Enable selector to find code for diagram elements"}
          >
            <MousePointer2 className="w-3 h-3 mr-1" />
            <span className="hidden sm:inline">{isSelectorMode ? "Selector On" : "Select Element"}</span>
            <span className="sm:hidden">Select</span>
          </Button>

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

      {/* Selector mode indicator */}
      {isSelectorMode && !isStreamingD2 && (
        <Alert className="rounded-none border-0 bg-blue-600 text-blue-100">
          <AlertDescription className="text-xs font-medium flex items-center">
            <MousePointer2 className="w-3 h-3 mr-2" />
            Selector active - Click any element in the diagram to find its code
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
            className={`w-full h-full bg-transparent text-sm font-mono resize-none border-none outline-none p-4 placeholder:text-green-400/50 ${selectedDiagramId && isSelectorMode ? 'text-white' : 'text-green-400'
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
