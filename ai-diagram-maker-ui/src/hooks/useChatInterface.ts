import { useState, useRef, useEffect, useCallback } from 'react';
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { type CustomUIMessage } from '@/types/message-metadata';
import { 
  extractStreamingD2Code, 
  extractD2CodeFromMarkdown, 
  isAutoFixMessage 
} from '@/lib/diagram-utils';
import { isD2CodeComplete } from '@/lib/d2-parser';
import { D2CodeSource } from '@/lib/diagram-types';

interface UseChatInterfaceProps {
  currentD2CodeRef: React.RefObject<string>;
  currentDiagramIdRef?: React.RefObject<string>;
  currentWorkspaceIdRef?: React.RefObject<string>;
  onD2CodeProcessed: (d2Code: string, source: D2CodeSource) => void;
  onStreamingD2Code: (d2Code: string) => void;
  onRenderD2: (d2Code: string) => Promise<void>;
  onSaveDiagram: (d2Code: string, message: CustomUIMessage, userPrompt: string, source: D2CodeSource, workspaceId?: string) => Promise<void>;
  onSetStreamingState: (state: {
    streamingD2Code?: string;
    isStreamingD2?: boolean;
    streamingMessageText?: string;
    streamingD2Html?: string;
    isAutoFixingError?: boolean;
  }) => void;
  lastUserPromptRef: React.RefObject<string>;
  viewMode: "chat" | "code";
  onViewModeChange: (mode: "chat" | "code") => void;
}

interface UseChatInterfaceReturn {
  messages: CustomUIMessage[];
  input: string;
  setInput: (value: string) => void;
  isLoading: boolean;
  files: FileList | undefined;
  setFiles: (files: FileList | undefined) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleSubmit: (e: React.FormEvent) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  triggerFileInput: () => void;
  append: (message: { role: "user"; content: string }) => Promise<void>;
  clearMessages: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sendMessage: any;
  status: string;
}

export const useChatInterface = ({
  currentD2CodeRef,
  currentDiagramIdRef,
  currentWorkspaceIdRef,
  onD2CodeProcessed,
  onStreamingD2Code,
  onRenderD2,
  onSaveDiagram,
  onSetStreamingState,
  lastUserPromptRef,
  viewMode,
  onViewModeChange
}: UseChatInterfaceProps): UseChatInterfaceReturn => {
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<FileList | undefined>(undefined);
  const [streamingMessageText, setStreamingMessageText] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null!);

  const { messages, sendMessage, status, setMessages } = useChat<CustomUIMessage>({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => ({
        diagramId: currentDiagramIdRef?.current,
        d2Code: currentD2CodeRef.current,
        workspaceId: currentWorkspaceIdRef?.current, // Use selected workspace
      }),
    }),
    onFinish: ({ message }) => {
      console.log("RAJA: useChatInterface - Message finished:", message);
      
      // Reset streaming state
      onSetStreamingState({
        isStreamingD2: false,
        streamingMessageText: "",
        streamingD2Html: "",
        isAutoFixingError: false
      });
      
      // Check if we have streaming D2 code to process
      const textParts = message.parts.filter((part: Record<string, unknown>) => part.type === 'text');
      const fullText = textParts.map((part: Record<string, unknown>) => 
        typeof part.text === 'string' ? part.text : JSON.stringify(part.text)
      ).join('');
      
      console.log('RAJA: useChatInterface - Extracted text from message:', {
        fullTextLength: fullText.length,
        hasTextParts: textParts.length > 0
      });
      
      const d2Code = extractD2CodeFromMarkdown(fullText);
      
      console.log('RAJA: useChatInterface - D2 code extraction result:', {
        hasD2Code: !!d2Code,
        d2CodeLength: d2Code?.length || 0,
        currentDiagramId: currentDiagramIdRef?.current,
        currentWorkspaceId: currentWorkspaceIdRef?.current,
        lastUserPrompt: lastUserPromptRef.current
      });
      
      if (d2Code) {
        onD2CodeProcessed(d2Code, D2CodeSource.STREAMED_D2_CODE);
        onViewModeChange("chat");
        
        // Save to database asynchronously
        if (lastUserPromptRef.current) {
          const currentWorkspaceId = currentWorkspaceIdRef?.current;
          console.log('RAJA: useChatInterface - Calling onSaveDiagram with:', {
            d2CodeLength: d2Code.length,
            source: D2CodeSource.TEXT_MARKDOWN_BLOCK,
            currentWorkspaceId,
            currentDiagramId: currentDiagramIdRef?.current
          });
          
          onSaveDiagram(d2Code, message, lastUserPromptRef.current, D2CodeSource.TEXT_MARKDOWN_BLOCK, currentWorkspaceId)
            .catch(error => console.error('RAJA: useChatInterface - Background database save failed:', error));
        } else {
          console.log('RAJA: useChatInterface - No lastUserPrompt, skipping save');
        }
      } else {
        console.log('RAJA: useChatInterface - No D2 code found in message, skipping save');
      }
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  // Monitor messages for streaming D2 code extraction
  useEffect(() => {
    if (messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') return;
    
    // Get the current streaming text from the last assistant message
    const textParts = lastMessage.parts.filter((part: Record<string, unknown>) => part.type === 'text');
    const currentText = textParts.map((part: Record<string, unknown>) => 
      typeof part.text === 'string' ? part.text : JSON.stringify(part.text)
    ).join('');
    
    // Check if this is different from our last processed text
    if (currentText !== streamingMessageText) {
      setStreamingMessageText(currentText);
      
      if (currentText) {
        const extractedD2Code = extractStreamingD2Code(currentText);

        if (extractedD2Code.trim()) {
          onStreamingD2Code(extractedD2Code);
          onSetStreamingState({ isStreamingD2: true });
          
          if (extractedD2Code.endsWith('\n')) {
            const isComplete = isD2CodeComplete(extractedD2Code);
            if (isComplete) {
              onRenderD2(extractedD2Code);
            }
          }
          
          // Auto-switch to chat view when D2 streaming starts
          if (viewMode !== "chat") {
            onViewModeChange("chat");
          }
        } else {
          // No D2 code found, reset streaming state if we were streaming
          onSetStreamingState({
            isStreamingD2: false,
            streamingD2Html: ""
          });
        }
      }
      
      onSetStreamingState({ streamingMessageText: currentText });
    }
  }, [messages, streamingMessageText, viewMode, onStreamingD2Code, onSetStreamingState, onRenderD2, onViewModeChange]);

  // Monitor when streaming should end
  useEffect(() => {
    if (!isLoading) {
      // Streaming ended, but keep streaming active if we have rendered SVG content
      // This will be handled by the parent component
    }
  }, [isLoading]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value);
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !files?.length) return;
    
    sendMessage({ 
      text: input,
      files: files
    });
    
    setInput("");
    setFiles(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [input, files, sendMessage]);

  const append = useCallback(async (message: { role: "user"; content: string }) => {
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: message.content }]
    });
  }, [sendMessage]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(e.target.files);
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    if (!files) return;
    const newFiles = Array.from(files);
    newFiles.splice(index, 1);
    
    const dt = new DataTransfer();
    newFiles.forEach(file => dt.items.add(file));
    setFiles(dt.files.length > 0 ? dt.files : undefined);
    
    if (fileInputRef.current && dt.files.length === 0) {
      fileInputRef.current.value = '';
    }
  }, [files]);

  const triggerFileInput = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setInput("");
    setFiles(undefined);
    setStreamingMessageText("");
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [setMessages]);

  return {
    messages: messages.filter((message) => {
      // Filter out auto error fix messages from display
      if (message.role === "user") {
        const textContent = message.parts
          .filter(part => part.type === 'text')
          .map(part => typeof part.text === 'string' ? part.text : JSON.stringify(part.text))
          .join('');
        return !isAutoFixMessage(textContent);
      }
      return true;
    }),
    input,
    setInput,
    isLoading,
    files,
    setFiles,
    fileInputRef,
    handleSubmit,
    handleInputChange,
    handleFileChange,
    removeFile,
    triggerFileInput,
    append,
    clearMessages,
    sendMessage,
    status
  };
};
