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
      console.log("🔧 RAJA CHAT onFinish called:", { 
        messageId: message.id, 
        role: message.role,
        partsCount: message.parts?.length || 0
      });
      
      // Reset streaming state
      console.log("🔧 RAJA CHAT Resetting streaming state");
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
      
      console.log("🔧 RAJA CHAT Extracted full text from message:", { 
        textLength: fullText.length,
        textPreview: fullText.substring(0, 200) + (fullText.length > 200 ? '...' : '')
      });
      
      const d2Code = extractD2CodeFromMarkdown(fullText);
      console.log("🔧 RAJA CHAT D2 code extraction result:", { 
        hasD2Code: !!d2Code,
        d2CodeLength: d2Code?.length || 0,
        d2CodePreview: d2Code ? d2Code.substring(0, 100) + (d2Code.length > 100 ? '...' : '') : 'null'
      });
      
      if (d2Code) {
        console.log("🔧 RAJA CHAT Processing extracted D2 code and switching to chat view");
        onD2CodeProcessed(d2Code, D2CodeSource.TEXT_MARKDOWN_BLOCK);
        onViewModeChange("chat");
        
        // Save to database asynchronously
        if (lastUserPromptRef.current) {
          console.log("🔧 RAJA CHAT Saving diagram to database asynchronously");
          const currentWorkspaceId = currentWorkspaceIdRef?.current;
          onSaveDiagram(d2Code, message, lastUserPromptRef.current, D2CodeSource.TEXT_MARKDOWN_BLOCK, currentWorkspaceId)
            .catch(error => console.error('🔧 RAJA CHAT Background database save failed:', error));
        } else {
          console.log("🔧 RAJA CHAT No last user prompt, skipping database save");
        }
      } else {
        console.log("🔧 RAJA CHAT No D2 code found in message, skipping processing");
      }
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  // Monitor messages for streaming D2 code extraction
  useEffect(() => {
    console.log("🔧 RAJA CHAT Streaming effect triggered:", { 
      messagesLength: messages.length,
      lastMessageRole: messages.length > 0 ? messages[messages.length - 1].role : 'none'
    });
    
    if (messages.length === 0) {
      console.log("🔧 RAJA CHAT No messages, returning early");
      return;
    }
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') {
      console.log("🔧 RAJA CHAT Last message is not from assistant, returning early");
      return;
    }
    
    // Get the current streaming text from the last assistant message
    const textParts = lastMessage.parts.filter((part: Record<string, unknown>) => part.type === 'text');
    const currentText = textParts.map((part: Record<string, unknown>) => 
      typeof part.text === 'string' ? part.text : JSON.stringify(part.text)
    ).join('');
    
    console.log("🔧 RAJA CHAT Current streaming text:", { 
      textLength: currentText.length,
      textPreview: currentText.substring(0, 200) + (currentText.length > 200 ? '...' : ''),
      isDifferentFromLast: currentText !== streamingMessageText
    });
    
    // Check if this is different from our last processed text
    if (currentText !== streamingMessageText) {
      console.log("🔧 RAJA CHAT Text changed, updating streaming message text");
      setStreamingMessageText(currentText);
      
      if (currentText) {
        console.log("🔧 RAJA CHAT Extracting streaming D2 code from current text");
        const extractedD2Code = extractStreamingD2Code(currentText);
        console.log("🔧 RAJA CHAT Extracted streaming D2 code:", { 
          hasD2Code: !!extractedD2Code.trim(),
          d2CodeLength: extractedD2Code.length,
          d2CodePreview: extractedD2Code.substring(0, 100) + (extractedD2Code.length > 100 ? '...' : '')
        });

        if (extractedD2Code.trim()) {
          console.log("🔧 RAJA CHAT Found D2 code, calling onStreamingD2Code and setting streaming state");
          onStreamingD2Code(extractedD2Code);
          onSetStreamingState({ isStreamingD2: true });
          
          if (extractedD2Code.endsWith('\n')) {
            console.log("🔧 RAJA CHAT D2 code ends with newline, checking if complete");
            const isComplete = isD2CodeComplete(extractedD2Code);
            console.log("🔧 RAJA CHAT D2 code completeness check:", { isComplete });
            if (isComplete) {
              console.log("🔧 RAJA CHAT D2 code is complete, calling onRenderD2");
              onRenderD2(extractedD2Code);
            }
          }
          
          // Auto-switch to chat view when D2 streaming starts
          if (viewMode !== "chat") {
            console.log("🔧 RAJA CHAT Switching to chat view for D2 streaming");
            onViewModeChange("chat");
          }
        } else {
          console.log("🔧 RAJA CHAT No D2 code found, resetting streaming state");
          // No D2 code found, reset streaming state if we were streaming
          onSetStreamingState({
            isStreamingD2: false,
            streamingD2Html: ""
          });
        }
      }
      
      console.log("🔧 RAJA CHAT Setting streaming message text in state");
      onSetStreamingState({ streamingMessageText: currentText });
    } else {
      console.log("🔧 RAJA CHAT Text unchanged, skipping processing");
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
    console.log("🔧 RAJA CHAT append called:", { 
      role: message.role,
      contentLength: message.content.length,
      contentPreview: message.content.substring(0, 200) + (message.content.length > 200 ? '...' : ''),
      isAutoFixMessage: message.content.startsWith('[AUTO_ERROR_FIX]')
    });
    
    console.log("🔧 RAJA CHAT About to call sendMessage with append message");
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: message.content }]
    });
    console.log("🔧 RAJA CHAT sendMessage completed for append");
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
