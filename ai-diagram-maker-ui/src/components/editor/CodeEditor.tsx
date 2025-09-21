"use client";

import { useRef, useEffect } from 'react';
import { Code, Save, Copy } from "lucide-react";
import { Streamdown } from "streamdown";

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
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <Code className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500">Start chatting to generate your diagram code</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-lg h-full overflow-hidden relative flex flex-col">
      {/* Header with D2 language reference and save button */}
      <div className="bg-gray-800 px-3 py-2 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center space-x-3">
          <a
            href="https://d2lang.com/tour/hello-world/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-400 hover:text-blue-300 hover:underline transition-colors"
            title="D2 Language Specification"
          >
            D2 Language Reference
          </a>
        </div>
        <div className="flex items-center space-x-2">
          {/* Save Button */}
          <button
            onClick={onSave}
            disabled={!hasUnsavedChanges || isSaving}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors flex items-center space-x-1 ${
              hasUnsavedChanges && !isSaving
                ? "bg-green-600 text-white hover:bg-green-700"
                : "bg-gray-600 text-gray-400 cursor-not-allowed"
            }`}
            title={hasUnsavedChanges ? "Save changes and compile" : "No changes to save"}
          >
            {isSaving ? (
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
            ) : (
              <Save className="w-3 h-3" />
            )}
            <span>{isSaving ? "Compiling..." : "Save"}</span>
          </button>
          
          {/* Copy button */}
          <button
            onClick={onCopy}
            className="p-1 hover:bg-gray-700 rounded transition-colors"
            title="Copy D2 Code"
          >
            <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-400' : 'text-gray-400'}`} />
          </button>
        </div>
      </div>
      
      {/* Streaming indicator */}
      {isStreamingD2 && (
        <div className="bg-blue-600 text-blue-100 px-3 py-1 text-xs font-medium flex items-center space-x-2">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-100"></div>
          <span>Streaming D2 code...</span>
        </div>
      )}
      
      {/* Unsaved changes indicator */}
      {hasUnsavedChanges && !isStreamingD2 && (
        <div className="bg-yellow-600 text-yellow-100 px-3 py-1 text-xs font-medium">
          Unsaved changes - Click Save to compile and save
        </div>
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
              console.log('RAJA: User manually changed D2 code in CodeEditor', {
                newCode: e.target.value,
                previousCode: editableD2Code,
                hasChanges: e.target.value !== currentD2Code,
                timestamp: new Date().toISOString()
              });
              onCodeChange(e.target.value);
            }}
            className="w-full h-full bg-transparent text-green-400 text-sm font-mono resize-none border-none outline-none p-4"
            style={{
              minHeight: '100%',
              fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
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
