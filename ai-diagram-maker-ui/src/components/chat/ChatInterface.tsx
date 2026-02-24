"use client";

import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code, extractTextFromMessageParts, cleanMarkdownArtifacts, hasClarificationQuestions } from '@/lib/diagram-utils';
import { chatMessageComponents } from '@/lib/streamdown-components';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { ChatBubble } from './ChatBubble';
import { InlineEditableTitle } from '@/components/ui/inline-editable-title';
import { ModernChatInput } from './ModernChatInput';
import { CollapsibleText } from '@/components/ui/collapsible-text';
import { TaskProgressIndicator } from './TaskProgressIndicator';
import { FileText } from "lucide-react";
import type { TaskProgressState } from '@/types/task-progress';

interface ChatInterfaceProps {
  messages: CustomUIMessage[];
  input: string;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  files: FileList | undefined;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (index: number) => void;
  onTriggerFileInput: () => void;
  onTriggerCodeUpload: () => void;
  showCodeUpload?: boolean; // Enable code upload button only for new diagrams
  // Title management props
  workspaceName?: string;
  diagramTitle: string;
  onTitleUpdate: (newTitle: string) => Promise<void>;
  canEditTitle: boolean;
  // Icon management props
  iconsEnabled: boolean;
  onIconsToggle: (enabled: boolean) => void;
  // Color theme props
  colorTheme: string;
  onColorThemeChange: (id: string) => void;
  diagramColorMode: 'light' | 'dark';
  onDiagramColorModeChange: (mode: 'light' | 'dark') => void;
  // Task progress
  taskProgress: TaskProgressState;
  onClearTaskProgress: () => void;
}

export const ChatInterface = ({
  messages,
  input,
  onInputChange,
  onSubmit,
  isLoading,
  files,
  fileInputRef,
  onFileChange,
  onRemoveFile,
  onTriggerFileInput,
  onTriggerCodeUpload,
  showCodeUpload = true,
  workspaceName,
  diagramTitle,
  onTitleUpdate,
  canEditTitle,
  iconsEnabled,
  onIconsToggle,
  colorTheme,
  onColorThemeChange,
  diagramColorMode,
  onDiagramColorModeChange,
  taskProgress,
  onClearTaskProgress
}: ChatInterfaceProps) => {
  return (
    <div className="flex flex-col h-full">
      {/* Diagram Title with Workspace - Fixed at top */}
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 flex-wrap">
          {workspaceName && (
            <>
              <span className="text-sm text-muted-foreground">{workspaceName}</span>
              <span className="text-sm text-muted-foreground">›</span>
            </>
          )}
          <InlineEditableTitle
            value={diagramTitle}
            onSave={onTitleUpdate}
            placeholder="New Diagram"
            disabled={!canEditTitle}
          />
        </div>
      </div>

      {/* Messages Area - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"
              }`}
          >
            <ChatBubble role={message.role}>
              {/* Display file attachments */}
              {message.parts
                .filter(part => part.type === 'file')
                .map((part, index) => {
                  const filePart = part as { type: 'file'; url: string; filename?: string; mediaType?: string };
                  return (
                    <div key={`file-${index}`} className="mb-2">
                      {filePart.mediaType?.startsWith('image/') ? (
                        <div className="mb-2">
                          <Image
                            src={filePart.url}
                            alt={filePart.filename || 'Uploaded image'}
                            width={400}
                            height={200}
                            className="max-w-full h-auto rounded border max-h-[200px]"
                          />
                          {filePart.filename && (
                            <div className={`text-xs mt-1 ${message.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                              }`}>
                              {filePart.filename}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={`flex items-center space-x-2 p-2 rounded border ${message.role === "user" ? "bg-primary/90 border-primary/60" : "bg-muted/50 border-border"
                          }`}>
                          <FileText className={`w-4 h-4 ${message.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                            }`} />
                          <span className={`text-sm ${message.role === "user" ? "text-primary-foreground/90" : "text-foreground"
                            }`}>
                            {filePart.filename || 'Uploaded file'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}

              {/* Display text content */}
              <CollapsibleText
                text={cleanMarkdownArtifacts(getTextWithoutD2Code(extractTextFromMessageParts(message.parts)))}
                maxLength={hasClarificationQuestions(extractTextFromMessageParts(message.parts)) ? 10000 : 200}
                className="text-sm"
                variant={message.role === "user" ? "user" : "assistant"}
                renderContent={(text) => (
                  <Streamdown
                    parseIncompleteMarkdown={true}
                    components={chatMessageComponents}
                  >
                    {text}
                  </Streamdown>
                )}
              />

              {/* Display metadata for assistant messages */}
              {message.role === 'assistant' && <MessageMetadata message={message} />}
            </ChatBubble>
          </div>
        ))}

        {taskProgress.isActive && (
          <div className="flex justify-start">
            <TaskProgressIndicator
              tasks={taskProgress.tasks}
              onComplete={onClearTaskProgress}
            />
          </div>
        )}
      </div>

      {/* Modern Chat Input - Fixed at bottom */}
      <div className="shrink-0  border-border bg-card">
        <ModernChatInput
          input={input}
          onInputChange={onInputChange}
          onSubmit={onSubmit}
          isLoading={isLoading}
          files={files}
          fileInputRef={fileInputRef}
          onFileChange={onFileChange}
          onRemoveFile={onRemoveFile}
          onTriggerFileInput={onTriggerFileInput}
          onTriggerCodeUpload={onTriggerCodeUpload}
          showCodeUpload={showCodeUpload}
          iconsEnabled={iconsEnabled}
          onIconsToggle={onIconsToggle}
          colorTheme={colorTheme}
          onColorThemeChange={onColorThemeChange}
          diagramColorMode={diagramColorMode}
          onDiagramColorModeChange={onDiagramColorModeChange}
        />
      </div>
    </div>
  );
};

