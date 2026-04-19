"use client";

import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code, extractTextFromMessageParts, cleanMarkdownArtifacts, hasClarificationQuestions, isPlanGenerationInternalMessage } from '@/lib/diagram-utils';
import { chatMessageComponents } from '@/lib/streamdown-components';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { ChatBubble } from './ChatBubble';
import { ModernChatInput } from './ModernChatInput';
import { CollapsibleText } from '@/components/ui/collapsible-text';
import { TaskProgressIndicator } from './TaskProgressIndicator';
import { ChatEmptyState } from './ChatEmptyState';
import { FileText } from "lucide-react";
import type { TaskProgressState } from '@/types/task-progress';
import type { WelcomePromptCardSelection } from '@/types/welcome-prompt-cards';
import type { InteractionMode } from '@/lib/diagram-types';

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
  /** Prompt cards empty state: parent enables icons and appends the prompt (see onboarding-ui.mdc) */
  onPromptSelect: (selection: WelcomePromptCardSelection) => void;
  /** First-time onboarding only; false once user has any diagram-linked conversation (see countUserDiagramLinkedConversations) */
  showWelcomePromptCards?: boolean;
  showCodeUpload?: boolean; // Enable code upload button only for new diagrams
  // Diagram type for prompt enhancement (default "auto" = no enhancement)
  diagramType?: string;
  onDiagramTypeChange?: (value: string) => void;
  // Icon management props
  iconsEnabled: boolean;
  onIconsToggle: (enabled: boolean) => void;
  // Task progress
  taskProgress: TaskProgressState;
  onClearTaskProgress: () => void;
  // Interaction mode (plan vs generate)
  interactionMode?: InteractionMode;
  onInteractionModeChange?: (mode: InteractionMode) => void;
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
  onPromptSelect,
  showWelcomePromptCards = true,
  showCodeUpload = true,
  diagramType = "auto",
  onDiagramTypeChange,
  iconsEnabled,
  onIconsToggle,
  taskProgress,
  onClearTaskProgress,
  interactionMode,
  onInteractionModeChange,
}: ChatInterfaceProps) => {
  return (
    <div className="flex flex-col h-full">
      {/* Messages Area - Scrollable */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && showWelcomePromptCards && (
          <ChatEmptyState
            onPromptSelect={onPromptSelect}
            onCodeUpload={onTriggerCodeUpload}
            showCodeUpload={showCodeUpload}
          />
        )}
        {messages.filter((message) => !isPlanGenerationInternalMessage(message)).map((message) => (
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

              {(() => {
                const rawText = cleanMarkdownArtifacts(
                  getTextWithoutD2Code(extractTextFromMessageParts(message.parts))
                );

                // If the message contains a code fence (e.g. ```mermaid), do not truncate.
                // This prevents a premature "Show more" button while streaming line-by-line.
                const containsCodeFence = rawText.includes('```');

                const defaultMaxLength = hasClarificationQuestions(
                  extractTextFromMessageParts(message.parts)
                )
                  ? 10000
                  : 200;

                return (
                  <CollapsibleText
                    text={rawText}
                    maxLength={containsCodeFence ? 1_000_000 : defaultMaxLength}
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
                );
              })()}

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
          diagramType={diagramType}
          onDiagramTypeChange={onDiagramTypeChange}
          interactionMode={interactionMode}
          onInteractionModeChange={onInteractionModeChange}
        />
      </div>
    </div>
  );
};

