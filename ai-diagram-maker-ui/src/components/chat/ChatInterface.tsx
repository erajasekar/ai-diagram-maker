"use client";

import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code, extractTextFromMessageParts, cleanMarkdownArtifacts } from '@/lib/diagram-utils';
import { chatMessageComponents } from '@/lib/streamdown-components';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { ChatBubble } from './ChatBubble';
import { InlineEditableTitle } from '@/components/ui/inline-editable-title';
import { ModernChatInput } from './ModernChatInput';
import { CollapsibleText } from '@/components/ui/collapsible-text';
import { FileText } from "lucide-react";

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
  // Title management props
  workspaceName?: string;
  diagramTitle: string;
  onTitleUpdate: (newTitle: string) => Promise<void>;
  canEditTitle: boolean;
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
  workspaceName,
  diagramTitle,
  onTitleUpdate,
  canEditTitle
}: ChatInterfaceProps) => {
  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Diagram Title with Workspace */}
        <div className="border-b border-border pb-3 mb-4">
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

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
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
                            <div className={`text-xs mt-1 ${
                              message.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                            }`}>
                              {filePart.filename}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={`flex items-center space-x-2 p-2 rounded border ${
                          message.role === "user" ? "bg-primary/90 border-primary/60" : "bg-muted/50 border-border"
                        }`}>
                          <FileText className={`w-4 h-4 ${
                            message.role === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                          }`} />
                          <span className={`text-sm ${
                            message.role === "user" ? "text-primary-foreground/90" : "text-foreground"
                          }`}>
                            {filePart.filename || 'Uploaded file'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              
              {/* Display text content */}
              {message.role === "user" ? (
                // User messages: Use CollapsibleText for long prompts with markdown rendering
                <CollapsibleText
                  text={cleanMarkdownArtifacts(getTextWithoutD2Code(extractTextFromMessageParts(message.parts)))}
                  maxLength={200}
                  className="text-sm"
                  variant="user"
                  renderContent={(text) => (
                    <Streamdown 
                      parseIncompleteMarkdown={true}
                      components={chatMessageComponents}
                    >
                      {text}
                    </Streamdown>
                  )}
                />
              ) : (
                // Assistant messages: Use Streamdown for markdown rendering
                <div className="text-sm">
                  <Streamdown 
                    parseIncompleteMarkdown={true}
                    components={chatMessageComponents}
                  >
                    {cleanMarkdownArtifacts(getTextWithoutD2Code(extractTextFromMessageParts(message.parts)))}
                  </Streamdown>
                </div>
              )}
              
              {/* Display metadata for assistant messages */}
              {message.role === 'assistant' && <MessageMetadata message={message} />}
            </ChatBubble>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <ChatBubble role="assistant">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm text-muted-foreground">Generating diagram...</span>
              </div>
            </ChatBubble>
          </div>
        )}
      </div>

      {/* Modern Chat Input - Fixed at bottom */}
      <div>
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
        />
      </div>
    </div>
  );
};

