"use client";

import { useRef, useEffect, useCallback, memo } from 'react';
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
  onCopy
}: CodeEditorProps) => {
  const codeViewRef = useRef<HTMLDivElement>(null);

  // RAJA: Log component renders
  console.log('RAJA: CodeEditor RENDER', {
    hasUnsavedChanges,
    isSaving,
    timestamp: new Date().toISOString()
  });

  // RAJA: Log props changes for debugging
  useEffect(() => {
    console.log('RAJA: CodeEditor props changed:', {
      hasUnsavedChanges,
      isSaving,
      isButtonDisabled: !hasUnsavedChanges || isSaving,
      editableD2CodeLength: editableD2Code.length,
      currentD2CodeLength: currentD2Code.length
    });
  }, [hasUnsavedChanges, isSaving, editableD2Code, currentD2Code]);

  // Stabilize event handlers to prevent re-renders
  const handleSaveClick = useCallback(() => {
    console.log('RAJA: handleSaveClick called', {
      hasUnsavedChanges,
      isSaving
    });
    onSave();
  }, [onSave, hasUnsavedChanges, isSaving]);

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
            onMouseEnter={(e) => {
              console.log('RAJA: Mouse entered Save button', {
                hasUnsavedChanges,
                isSaving,
                isDisabled: !hasUnsavedChanges || isSaving,
                targetElement: e.target,
                currentTargetElement: e.currentTarget,
                targetTagName: (e.target as HTMLElement).tagName,
                currentTargetTagName: (e.currentTarget as HTMLElement).tagName
              });
            }}
            onMouseLeave={(e) => {
              console.log('RAJA: Mouse left Save button', {
                targetElement: e.target,
                relatedTarget: e.relatedTarget,
                relatedTagName: e.relatedTarget ? (e.relatedTarget as HTMLElement).tagName : 'null'
              });
            }}
            onMouseDown={(e) => {
              console.log('RAJA: Mouse DOWN on Save button', {
                button: e.button,
                buttons: e.buttons,
                hasUnsavedChanges,
                isSaving,
                isDisabled: !hasUnsavedChanges || isSaving,
                target: e.target,
                currentTarget: e.currentTarget
              });
            }}
            onMouseUp={(e) => {
              console.log('RAJA: Mouse UP on Save button', {
                button: e.button,
                hasUnsavedChanges,
                isSaving
              });
            }}
            onClick={(e) => {
              console.log('RAJA: Save button ONCLICK fired!', {
                hasUnsavedChanges,
                isSaving,
                isDisabled: !hasUnsavedChanges || isSaving,
                timestamp: new Date().toISOString(),
                event: e,
                defaultPrevented: e.defaultPrevented,
                propagationStopped: e.isPropagationStopped()
              });
              handleSaveClick();
              console.log('RAJA: handleSaveClick() called');
            }}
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
            className="h-7 w-7"
            title="Copy D2 Code"
          >
            <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-400' : ''}`} />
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
              components={{
                pre: ({ children, ...props }) => (
                  <pre {...props} className="bg-transparent text-green-400 text-sm font-mono whitespace-pre-wrap">
                    {children}
                  </pre>
                ),
                code: ({ children, ...props }) => (
                  <code {...props} className="bg-transparent text-green-400 text-sm font-mono">
                    {children}
                  </code>
                )
              }}
            >
              {`\`\`\`d2\n${streamingD2Code}`}
            </Streamdown>
          </div>
        ) : (
            <textarea
            value={editableD2Code}
            onChange={(e) => {
              console.log('RAJA: Code changed in editor', {
                newLength: e.target.value.length,
                oldLength: editableD2Code.length,
                hasUnsavedChanges
              });
              onCodeChange(e.target.value);
            }}
            className="w-full h-full bg-transparent text-green-400 text-sm font-mono resize-none border-none outline-none p-4 placeholder:text-green-400/50"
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

// Memoize component to prevent unnecessary re-renders from parent
export const MemoizedCodeEditor = memo(CodeEditor);
