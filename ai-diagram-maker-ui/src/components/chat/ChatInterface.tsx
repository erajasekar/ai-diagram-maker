"use client";

import { Send, Paperclip, X, FileImage, FileText } from "lucide-react";
import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code } from '@/lib/diagram-utils';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { ChatBubble } from './ChatBubble';
import { InlineEditableTitle } from '@/components/ui/inline-editable-title';
import { useHasCredits } from '@/hooks/useCredits';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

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
  // Title management props
  diagramTitle: string;
  onTitleUpdate: (newTitle: string) => Promise<void>;
  canEditTitle: boolean;
}

export const ChatInterface = ({
  messages,
  isLoading,
  diagramTitle,
  onTitleUpdate,
  canEditTitle
}: ChatInterfaceProps) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {/* Diagram Title */}
      <div className="border-b border-border pb-3 mb-4">
        <InlineEditableTitle
          value={diagramTitle}
          onSave={onTitleUpdate}
          placeholder="New Diagram"
          disabled={!canEditTitle}
          className="justify-center"
        />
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
            <div className="text-sm">
              <Streamdown parseIncompleteMarkdown={true}>
                {getTextWithoutD2Code(
                  message.parts
                    .filter(part => part.type === 'text')
                    .map(part => typeof part.text === 'string' ? part.text : JSON.stringify(part.text))
                    .join('')
                )}
              </Streamdown>
            </div>
            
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
  );
};

interface ChatInputProps {
  input: string;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  files: FileList | undefined;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (index: number) => void;
  onTriggerFileInput: () => void;
}

export const ChatInput = ({
  input,
  onInputChange,
  onSubmit,
  isLoading,
  files,
  fileInputRef,
  onFileChange,
  onRemoveFile,
  onTriggerFileInput
}: ChatInputProps) => {
  const { hasCredits, isLoading: creditsLoading } = useHasCredits();

  const canSubmit = !isLoading && !creditsLoading && hasCredits && (input.trim() || files?.length);

  return (
    <div className="border-t border-border p-4 bg-card/50 backdrop-blur-sm">
      {/* File Attachments Preview */}
      {files && files.length > 0 && (
        <div className="mb-4 p-4 bg-muted/30 rounded-lg border border-border/60 shadow-sm">
          <div className="text-xs text-muted-foreground mb-2 font-medium">Attachments ({files.length}):</div>
          <div className="space-y-2">
            {Array.from(files).map((file, index) => (
              <div key={index} className="flex items-center justify-between bg-card/80 p-3 rounded-md border border-border/60 shadow-xs hover:shadow-sm transition-shadow duration-200">
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                  {file.type.startsWith('image/') ? (
                    <FileImage className="w-4 h-4 text-primary flex-shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <span className="text-sm text-foreground truncate" title={file.name}>
                    {file.name}
                  </span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveFile(index)}
                  className="ml-2 h-6 w-6 p-0 hover:bg-muted"
                  title="Remove file"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileChange}
        multiple
        accept="image/*,.pdf,.txt,.md,.doc,.docx"
        className="hidden"
      />
      
      <form onSubmit={onSubmit} className="flex space-x-3 items-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onTriggerFileInput}
          title="Attach files (images, PDFs, documents)"
          disabled={!hasCredits}
          className="h-10 w-10 hover:bg-muted/80 transition-colors duration-200"
        >
          <Paperclip className="w-5 h-5" />
        </Button>
        <Textarea
          value={input}
          onChange={onInputChange}
          placeholder={
            creditsLoading 
              ? "Loading..." 
              : hasCredits 
                ? "Describe your diagram... Eg. 'Create a diagram for user calling API which executes database query'" 
                : "No credits available..."
          }
          rows={3}
          className="flex-1 resize-none focus-visible:border-primary focus-visible:ring-primary/20 focus-visible:ring-2 transition-all duration-200 ease-in-out"
          disabled={isLoading || !hasCredits}
        />
        
        {/* Send Button */}
        <Button
          type="submit"
          size="icon"
          disabled={!canSubmit}
          title={hasCredits ? "Send message" : "No credits available"}
          className="h-10 w-10 bg-primary hover:bg-primary/90 disabled:opacity-50 transition-all duration-200"
        >
          <Send className="w-5 h-5" />
        </Button>
      </form>
    </div>
  );
};
