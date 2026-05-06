"use client";

import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code, extractTextFromMessageParts, cleanMarkdownArtifacts, isPlanGenerationInternalMessage } from '@/lib/diagram-utils';
import { ClarifyingQuestionCard } from './ClarifyingQuestionCard';
import type { ClarifyingQuestion } from '@/lib/server/ai-tools';
import { chatMessageComponents } from '@/lib/streamdown-components';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { ChatBubble } from './ChatBubble';
import { ModernChatInput } from './ModernChatInput';
import { CollapsibleText } from '@/components/ui/collapsible-text';
import { TaskProgressIndicator } from './TaskProgressIndicator';
import { ChatEmptyState } from './ChatEmptyState';
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskProgressState } from '@/types/task-progress';
import type { WelcomePromptCardSelection } from '@/types/welcome-prompt-cards';
import type { InteractionMode } from '@/lib/diagram-types';
import type { DiagramLlmOption } from '@/lib/llm-model-options';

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
  diagramLlmOptions?: DiagramLlmOption[];
  selectedDiagramLlmOptionId?: string | null;
  onDiagramLlmModelChange?: (
    optionId: string,
    choice: { provider: DiagramLlmOption['provider']; modelId: string }
  ) => void;
  onOpenPricingModal?: (location: string) => void;
  // Icon management props
  iconsEnabled: boolean;
  onIconsToggle: (enabled: boolean) => void;
  // Task progress
  taskProgress: TaskProgressState;
  onClearTaskProgress: () => void;
  // Interaction mode (plan vs generate)
  interactionMode?: InteractionMode;
  onInteractionModeChange?: (mode: InteractionMode) => void;
  /** Called when the user submits answers to a clarifying question card */
  onClarifyingAnswerSubmit?: (answer: string) => void;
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
  diagramLlmOptions = [],
  selectedDiagramLlmOptionId = null,
  onDiagramLlmModelChange,
  onOpenPricingModal,
  iconsEnabled,
  onIconsToggle,
  taskProgress,
  onClearTaskProgress,
  interactionMode,
  onInteractionModeChange,
  onClarifyingAnswerSubmit,
}: ChatInterfaceProps) => {
  // Index of the last assistant message that contains a clarifying question tool part
  const lastQuestionMessageIndex = (() => {
    const filtered = messages.filter((m) => !isPlanGenerationInternalMessage(m));
    for (let i = filtered.length - 1; i >= 0; i--) {
      if (
        filtered[i].role === 'assistant' &&
        filtered[i].parts.some(
          (p: Record<string, unknown>) => p.type === 'tool-ask_clarifying_question'
        )
      ) {
        return i;
      }
    }
    return -1;
  })();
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
        {messages.filter((message) => !isPlanGenerationInternalMessage(message)).map((message, messageIndex) => {
          const hasClarifyingTool =
            message.role === "assistant" &&
            message.parts.some(
              (p: Record<string, unknown>) => p.type === "tool-ask_clarifying_question"
            );

          return (
          <div
            key={message.id}
            className={cn(
              "flex",
              message.role === "user" ? "justify-end" : "justify-start",
              hasClarifyingTool && "w-full min-w-0"
            )}
          >
            <ChatBubble
              role={message.role}
              className={cn(hasClarifyingTool && "max-w-full w-full min-w-0")}
            >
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

                return (
                  <CollapsibleText
                    text={rawText}
                    maxLength={containsCodeFence ? 1_000_000 : 200}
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

              {/* Render clarifying question cards for assistant messages */}
              {message.role === 'assistant' && (() => {
                const toolPart = message.parts.find(
                  (p: Record<string, unknown>) => p.type === 'tool-ask_clarifying_question'
                ) as Record<string, unknown> | undefined;

                if (!toolPart) return null;

                // AI SDK stores tool call args in 'args' and execute() result in 'result'
                const toolData = (toolPart.args ?? toolPart.result ?? toolPart.input ?? toolPart.output ?? {}) as {
                  assessment?: string;
                  questions?: ClarifyingQuestion[];
                };

                if (!toolData.assessment || !Array.isArray(toolData.questions) || toolData.questions.length === 0) return null;

                const isInteractive = messageIndex === lastQuestionMessageIndex && !!onClarifyingAnswerSubmit && !isLoading;

                return (
                  <ClarifyingQuestionCard
                    key={message.id}
                    assessment={toolData.assessment}
                    questions={toolData.questions}
                    onSubmit={onClarifyingAnswerSubmit ?? (() => {})}
                    disabled={!isInteractive}
                  />
                );
              })()}

              {/* Display metadata for assistant messages */}
              {message.role === 'assistant' && <MessageMetadata message={message} />}
            </ChatBubble>
          </div>
          );
        })}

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
          diagramLlmOptions={diagramLlmOptions}
          selectedDiagramLlmOptionId={selectedDiagramLlmOptionId}
          onDiagramLlmModelChange={onDiagramLlmModelChange}
          onOpenPricingModal={onOpenPricingModal}
        />
      </div>
    </div>
  );
};

