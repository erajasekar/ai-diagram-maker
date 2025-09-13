"use client";

import { Send, Paperclip, X, FileImage, FileText } from "lucide-react";
import Image from 'next/image';
import { Streamdown } from "streamdown";
import { getTextWithoutD2Code } from '@/lib/diagram-utils';
import { type CustomUIMessage } from '@/types/message-metadata';
import { MessageMetadata } from './MessageMetadata';
import { InlineEditableTitle } from '@/components/ui/inline-editable-title';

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
      <div className="border-b border-gray-200 pb-3 mb-4">
        <InlineEditableTitle
          value={diagramTitle}
          onSave={onTitleUpdate}
          placeholder="New Diagram"
          disabled={!canEditTitle}
          className="justify-center"
        />
      </div>

      {messages.length === 0 && (
        <div className="text-center py-8">
          <div className="bg-blue-50 rounded-lg p-6 max-w-md mx-auto">
            <h3 className="text-lg font-medium text-blue-900 mb-2">
              Welcome to AI Diagram Maker!
            </h3>
            <p className="text-blue-700 text-sm mb-4">
              Describe your software architecture, and I&apos;ll create a professional diagram for you.
            </p>
            <div className="text-left text-xs text-blue-600 space-y-1">
              <p>Try examples like:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>&quot;Create a diagram for user calling API which executes database query&quot;</li>
                <li>&quot;Create a simple diagram to explain binary search algorithm&quot;</li>
                <li>&quot;Create a diagram from uploaded image&quot;</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${
            message.role === "user" ? "justify-end" : "justify-start"
          }`}
        >
          <div
            className={`max-w-[80%] rounded-lg px-4 py-2 ${
              message.role === "user"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-900"
            }`}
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
                          className="max-w-full h-auto rounded border"
                          style={{ maxHeight: '200px' }}
                        />
                        {filePart.filename && (
                          <div className={`text-xs mt-1 ${
                            message.role === "user" ? "text-blue-100" : "text-gray-600"
                          }`}>
                            {filePart.filename}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`flex items-center space-x-2 p-2 rounded border ${
                        message.role === "user" ? "bg-blue-500 border-blue-400" : "bg-white border-gray-200"
                      }`}>
                        <FileText className={`w-4 h-4 ${
                          message.role === "user" ? "text-blue-100" : "text-gray-500"
                        }`} />
                        <span className={`text-sm ${
                          message.role === "user" ? "text-blue-100" : "text-gray-700"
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
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start">
          <div className="bg-gray-100 rounded-lg px-4 py-2 max-w-[80%]">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span className="text-sm text-gray-600">Generating diagram...</span>
            </div>
          </div>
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
  return (
    <div className="border-t border-gray-200 p-4">
      {/* File Attachments Preview */}
      {files && files.length > 0 && (
        <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div className="text-xs text-gray-600 mb-2 font-medium">Attachments ({files.length}):</div>
          <div className="space-y-2">
            {Array.from(files).map((file, index) => (
              <div key={index} className="flex items-center justify-between bg-white p-2 rounded border">
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                  {file.type.startsWith('image/') ? (
                    <FileImage className="w-4 h-4 text-blue-500 flex-shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  )}
                  <span className="text-sm text-gray-700 truncate" title={file.name}>
                    {file.name}
                  </span>
                  <span className="text-xs text-gray-500 flex-shrink-0">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveFile(index)}
                  className="ml-2 p-1 hover:bg-gray-100 rounded transition-colors flex-shrink-0"
                  title="Remove file"
                >
                  <X className="w-3 h-3 text-gray-400" />
                </button>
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
      
      <form onSubmit={onSubmit} className="flex space-x-2">
        <button
          type="button"
          onClick={onTriggerFileInput}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          title="Attach files (images, PDFs, documents)"
        >
          <Paperclip className="w-5 h-5 text-gray-600" />
        </button>
        <textarea
          value={input}
          onChange={onInputChange}
          placeholder="Describe your diagram..."
          rows={3}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || (!input.trim() && !files?.length)}
          className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
