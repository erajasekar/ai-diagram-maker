"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Code, Eye, ArrowLeft, Paperclip, RotateCcw, Copy, Download, Save, ZoomIn, ZoomOut, Maximize, RotateCw, X, FileImage, FileText, Settings, CheckCircle, AlertCircle, Clock, DollarSign, Timer, Cpu } from "lucide-react";
import Link from "next/link";
import { User } from '@supabase/supabase-js';
import Header from './Header';
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Streamdown } from "streamdown";
import { 
  loadCachedMCPTools, 
  saveMCPToolsToCache,
  MCPTool
} from "@/lib/mcp-utils";
import { isD2CodeComplete } from '@/lib/d2-parser';
import { compileD2ClientSide, D2CompilationResult } from '@/lib/d2-client-compiler';
import { getToolDisplayName } from '@/lib/d2-mcp-tools-utils';
import { type CustomUIMessage, hasMessageMetadata } from '@/types/message-metadata';
import { saveDiagramAndRevisionAndConversationAction } from '@/lib/server/diagram-actions';

// Maximum number of times to retry D2 code generation when LLM-generated code fails compilation
const MAX_LLM_D2_CODE_RETRY = parseInt(process.env.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY || "3");

// Enum for D2 code source types
enum D2CodeSource {
  TOOL_RESULT = "tool_result",
  STREAMED_D2_CODE = "streamed_d2_code",
  TEXT_MARKDOWN_BLOCK = "text_markdown_block"
}





interface AuthenticatedChatPageProps {
  user: User;
}

export default function AuthenticatedChatPage({ user }: AuthenticatedChatPageProps) {
  const [viewMode, setViewMode] = useState<"canvas" | "code">("canvas");
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [editableD2Code, setEditableD2Code] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [compilationError, setCompilationError] = useState<string>("");
  const [isAutoFixingError, setIsAutoFixingError] = useState<boolean>(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  
  // Zoom control state
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [zoomTranslateX, setZoomTranslateX] = useState<number>(0);
  const [zoomTranslateY, setZoomTranslateY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [lastMouseX, setLastMouseX] = useState<number>(0);
  const [lastMouseY, setLastMouseY] = useState<number>(0);
  
  // Retry mechanism state
  const [retryCount, setRetryCount] = useState<number>(0);
  
  // Streaming D2 code state
  const [streamingD2Code, setStreamingD2Code] = useState<string>("");
  const [isStreamingD2, setIsStreamingD2] = useState<boolean>(false);
  const [streamingMessageText, setStreamingMessageText] = useState<string>("");
  const [streamingD2Html, setStreamingD2Html] = useState<string>("");
  const [isRenderingStreamingD2, setIsRenderingStreamingD2] = useState<boolean>(false);


  
  // MCP tools state
  const [mcpTools, setMcpTools] = useState<MCPTool[]>([]);
  
  // Diagram management state
  const [currentDiagramId, setCurrentDiagramId] = useState<string>(""); // Database diagram ID
  const [currentDiagramRevisionId, setCurrentDiagramRevisionId] = useState<string>(""); // Latest revision ID for MCP tools
  
  // Track the last user prompt for saving to database
  const [lastUserPrompt, setLastUserPrompt] = useState<string>("");
  
  // Refs to store current values for the transport body function
  const mcpToolsRef = useRef<MCPTool[]>([]);
  const diagramIdRef = useRef<string>(""); // Database diagram ID
  const diagramRevisionIdRef = useRef<string>(""); // Latest revision ID
  const currentD2CodeRef = useRef<string>("");
  const retryCountRef = useRef<number>(0);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);
  const codeViewRef = useRef<HTMLDivElement>(null);

  // Function to test MCP connection and list available tools
  const loadMCPTools = useCallback(async () => {
    try {
      console.log('Testing MCP server connection via API...');
      
      // Test MCP server connection via API
      const healthResponse = await fetch('/api/mcp');
      if (!healthResponse.ok) {
        throw new Error(`MCP server health check failed: ${healthResponse.status}`);
      }
      
      const healthData = await healthResponse.json();
      if (healthData.status !== 'connected') {
        throw new Error('MCP server is not connected');
      }
      
      // Only list tools if we don't already have them cached
      if (mcpTools.length === 0) {
        const toolsResponse = await fetch('/api/mcp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'listTools' }),
        });
        
        if (!toolsResponse.ok) {
          throw new Error(`Failed to list tools: ${toolsResponse.status}`);
        }
        
        const toolsData = await toolsResponse.json();
        const toolList = toolsData.tools || [];
        
        if (toolList.length > 0) {
          setMcpTools(toolList);
          saveMCPToolsToCache(toolList);
        } else {
          console.log('No tools found on the MCP server.');
        }
      } else {
        console.log('Using cached MCP tools, skipping tool listing');
      }
        
    } catch (error) {
      console.error('❌ Error connecting to MCP server:', error);
      
      // Try to load cached tools from localStorage
      const cachedTools = loadCachedMCPTools();
      if (cachedTools.length > 0) {
        setMcpTools(cachedTools);
      }
    }
  }, [mcpTools.length]);



  // Load cached MCP tools on component mount and connect to MCP server
  useEffect(() => {
    // Load cached tools first
    const cachedTools = loadCachedMCPTools();
    if (cachedTools.length > 0) {
      setMcpTools(cachedTools);
    }

    // Always load MCP tools on component mount
    loadMCPTools();
  }, [loadMCPTools]);

  // Cleanup MCP connection on component unmount
  useEffect(() => {
    return () => {
      // MCP client cleanup is handled by the server-side proxy
      // No need to close the client connection from browser side
    };
  }, []);

  // Helper function to save diagram to database asynchronously
  const saveDiagramToDatabase = async (
    d2Code: string, 
    message: CustomUIMessage, 
    userPrompt: string,
    source: D2CodeSource
  ) => {
    try {
      // Extract metadata from the message if available
      const metadata = hasMessageMetadata(message) ? message.metadata : undefined;
      
      // Determine if we should update existing diagram or create new one
      const shouldUpdateExisting = source === D2CodeSource.TOOL_RESULT && currentDiagramId;
      
      // Generate a title based on the user prompt (first 50 chars)
      const title = userPrompt.length > 50 ? 
        userPrompt.substring(0, 47) + '...' : 
        userPrompt || 'AI Generated Diagram';
      
      console.log(`💾 Saving diagram to database (${shouldUpdateExisting ? 'update' : 'create'})...`);
      
      const result = await saveDiagramAndRevisionAndConversationAction({
        // Diagram data
        diagramId: shouldUpdateExisting ? currentDiagramId : undefined,
        title: shouldUpdateExisting ? undefined : title,
        d2Code,
        changeComment: `Generated from AI chat (${source})`,
        workspaceId: undefined, // Will use default workspace
        
        // Conversation data
        prompt: userPrompt,
        inputTokens: metadata?.inputTokens,
        outputTokens: metadata?.outputTokens,
        totalTokens: metadata?.totalTokens,
        costInCredits: undefined, // We're using USD costs
        costInUsd: metadata?.totalCost,
        processingTime: metadata?.executionTime,
        errorMessage: undefined
      });
      
      if (result.success && result.data) {
        const { diagram, conversation } = result.data;
        const latestRevision = diagram.revisions[0]; // Latest revision is first due to desc order
        
        console.log(`✅ Diagram saved successfully:`, {
          diagramId: diagram.id,
          latestRevisionId: latestRevision.id,
          conversationId: conversation.id,
          isNewDiagram: !shouldUpdateExisting
        });
        
        // Always update both diagram ID and revision ID
        setCurrentDiagramId(diagram.id); // Store diagram ID for database operations
        setCurrentDiagramRevisionId(latestRevision.id); // Store revision ID for MCP tools
        diagramIdRef.current = diagram.id;
        diagramRevisionIdRef.current = latestRevision.id;
        
        console.log(`📝 Updated diagram ID: ${diagram.id}, revision ID: ${latestRevision.id}`);
      } else {
        console.error('❌ Failed to save diagram:', result.error);
      }
    } catch (error) {
      console.error('❌ Error saving diagram to database:', error);
    }
  };

  // Helper function to process extracted D2 code
  const processD2Code = (d2Code: string, source: D2CodeSource) => {
    console.log(`Extracted D2 code from ${source}:`);
    
    // If source is streamed D2 code, clear current diagram ID since LLM generated new diagram
    // instead of using tools to modify existing diagram
    if (source !== D2CodeSource.TOOL_RESULT) {
      setCurrentDiagramId("");
      diagramIdRef.current = "";
      console.log('Cleared diagram ID for streamed D2 code - LLM generated new diagram');
    }
    
    setCurrentD2Code(d2Code);
    setEditableD2Code(d2Code);
    setHasUnsavedChanges(false);
    compileD2Code(d2Code, true); // Pass true to indicate this is LLM-generated
  };

  // Helper function to get text content without D2 code blocks
  const getTextWithoutD2Code = (text: string): string => {
    // Remove complete D2 blocks
    let filteredText = text.replace(/```d2\n[\s\S]*?\n```/g, '');
    
    // Remove incomplete D2 blocks (streaming)
    filteredText = filteredText.replace(/```d2\n[\s\S]*$/g, '');
    
    return filteredText.trim();
  };


  // Helper function to render tool calls
  const renderToolCalls = (message: { parts: Array<Record<string, unknown>> }) => {
    const toolParts = message.parts.filter((part: Record<string, unknown>) => 
      typeof part.type === 'string' && part.type.startsWith('tool-')
    );

    if (toolParts.length === 0) return null;

    return (
      <div className="mt-3 space-y-2">
        {toolParts.map((toolPart: Record<string, unknown>, index: number) => {
          const toolName = getToolDisplayName(toolPart.type as string);
          const hasOutput = toolPart.output !== undefined;
          const output = toolPart.output as Record<string, unknown> | undefined;
          const isSuccess = hasOutput && output?.success !== false;
          
          return (
            <div key={index} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Settings className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-gray-900">{toolName}</span>
                </div>
                <div className="flex items-center space-x-1">
                  {!hasOutput ? (
                    <>
                      <Clock className="w-3 h-3 text-yellow-500" />
                      <span className="text-xs text-yellow-600">Executing...</span>
                    </>
                  ) : isSuccess ? (
                    <>
                      <CheckCircle className="w-3 h-3 text-green-500" />
                      <span className="text-xs text-green-600">Success</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-red-500" />
                      <span className="text-xs text-red-600">Error</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Helper function to render message metadata
  const renderMessageMetadata = (message: CustomUIMessage) => {
    if (!hasMessageMetadata(message) || !message.metadata) return null;

    const metadata = message.metadata;
    const hasRelevantMetadata = 
      metadata.totalTokens || 
      metadata.totalCost || 
      metadata.executionTime || 
      metadata.model;

    if (!hasRelevantMetadata) return null;

    return (
      <div className="mt-2 pt-2 border-t border-gray-200">
        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
          {metadata.totalTokens && (
            <div className="flex items-center space-x-1" title="Token Usage">
              <span className="w-3 h-3 text-center text-xs font-bold">T</span>
              <span>{metadata.totalTokens.toLocaleString()}</span>
            </div>
          )}
          
          {metadata.totalCost && (
            <div className="flex items-center space-x-1" title="Cost">
              <DollarSign className="w-3 h-3" />
              <span>${metadata.totalCost.toFixed(4)}</span>
            </div>
          )}
          
          {metadata.executionTime && (
            <div className="flex items-center space-x-1" title="Execution Time">
              <Timer className="w-3 h-3" />
              <span>{(metadata.executionTime / 1000).toFixed(1)}s</span>
            </div>
          )}
          
        </div>
      </div>
    );
  };

  // Function to render D2 code using client-side terrastruct/d2
  const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
    
    setIsRenderingStreamingD2(true);
    try {
      console.log('🎨 Starting client-side D2 compilation...');
      const result: D2CompilationResult = await compileD2ClientSide(d2Code);
    
      if (result.svg) {
        console.log('🎨 Client-side compilation - Success, SVG Length:', result.svg.length);
        
        const svgToSet = typeof result.svg === 'string' ? result.svg : '';
        setStreamingD2Html(svgToSet);
        setCompiledSvg(result.svg);
       
      } else {
        console.log('❌ CLIENT-SIDE COMPILATION FAILED - Error:', result.error);
        // Don't update streamingD2Html to preserve any successful render
      }
    } catch (error) {
      console.error("Failed to render D2 with client-side terrastruct:", error);
    } finally {
      setIsRenderingStreamingD2(false);
    }
  }, []);

  const { messages, sendMessage, status } = useChat<CustomUIMessage>({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => {

        return {
          mcpTools: mcpToolsRef.current, // Pass MCP tools to the API
          diagramRevisionId: diagramRevisionIdRef.current, // Pass current diagram revision ID for MCP tools
          d2Code: currentD2CodeRef.current, // Pass current D2 code for context
        };
      },
    }),
    onFinish: ({ message }) => {
      console.log("RAJA Message:", message);
      
      // Reset streaming state
      setIsStreamingD2(false);
      setStreamingMessageText("");
      setStreamingD2Html("");
      setIsAutoFixingError(false); // Clear auto-fixing state when LLM response finishes
      
      // Check for D2 code in Oracle API tool call results
      const oracleToolTypes = [
        'tool-d2_oracle_set',
        'tool-d2_oracle_delete', 
        'tool-d2_oracle_move',
        'tool-d2_oracle_rename'
      ];
      
      // Collect all tool outputs with D2 code and their sequence IDs
      const toolOutputsWithD2Code: Array<{ d2Code: string; sequenceId: number }> = [];
      
      for (const toolType of oracleToolTypes) {
        const toolParts = message.parts.filter((part: Record<string, unknown>) => part.type === toolType);
        for (const toolPart of toolParts) {
          const toolPartWithOutput = toolPart as Record<string, unknown>;
          const output = toolPartWithOutput.output as Record<string, unknown>;
          if (output?.success === true && output?.d2Code && output?.sequenceId) {
            console.log('Found D2 code in tool results with sequenceId:', output.sequenceId);
            toolOutputsWithD2Code.push({
              d2Code: output.d2Code as string,
              sequenceId: output.sequenceId as number
            });
          }
        }
      }
      
      // If we found tool outputs with D2 code, pick the one with the largest sequenceId
      if (toolOutputsWithD2Code.length > 0) {
        const latestToolOutput = toolOutputsWithD2Code.reduce((latest, current) => 
          current.sequenceId > latest.sequenceId ? current : latest
        );
        
        console.log('Selected tool output with largest sequenceId:', latestToolOutput.sequenceId);
        
        processD2Code(latestToolOutput.d2Code, D2CodeSource.TOOL_RESULT);
        setStreamingD2Code(""); // Clear streaming code
        // Auto-switch to canvas view when D2 code processing completes
        setViewMode("canvas");
        
        // Save to database asynchronously (optimized for performance)
        if (lastUserPrompt) {
          saveDiagramToDatabase(latestToolOutput.d2Code, message, lastUserPrompt, D2CodeSource.TOOL_RESULT)
            .catch(error => console.error('Background database save failed:', error));
        }
        
        return; // Exit early if we found D2 code in tool results
      }
      
      // Check if we have streaming D2 code to process
      if (streamingD2Code.trim()) {
        processD2Code(streamingD2Code, D2CodeSource.STREAMED_D2_CODE);
        setStreamingD2Code(""); // Clear streaming code after processing
        // Auto-switch to canvas view when D2 code processing completes
        setViewMode("canvas");
        return;
      }
      
      // Fallback: Find text parts in the message and extract D2 code from markdown blocks
      const textParts = message.parts.filter((part: Record<string, unknown>) => part.type === 'text');
      const fullText = textParts.map((part: Record<string, unknown>) => typeof part.text === 'string' ? part.text : JSON.stringify(part.text)).join('');
      const d2CodeMatch = fullText.match(/```d2\n([\s\S]*?)\n```/);
      if (d2CodeMatch) {
        processD2Code(d2CodeMatch[1], D2CodeSource.TEXT_MARKDOWN_BLOCK);
        // Auto-switch to canvas view when D2 code processing completes
        setViewMode("canvas");
        
        // Save to database asynchronously (optimized for performance)
        if (lastUserPrompt) {
          saveDiagramToDatabase(d2CodeMatch[1], message, lastUserPrompt, D2CodeSource.TEXT_MARKDOWN_BLOCK)
            .catch(error => console.error('Background database save failed:', error));
        }
      }
    },
  });

  // Update refs whenever state changes
  useEffect(() => {
    mcpToolsRef.current = mcpTools;
  }, [mcpTools]);

  useEffect(() => {
    diagramIdRef.current = currentDiagramId;
    console.log('Updated diagramIdRef:', currentDiagramId);
  }, [currentDiagramId]);

  useEffect(() => {
    currentD2CodeRef.current = currentD2Code;
    console.log('Updated currentD2CodeRef:', currentD2Code);
  }, [currentD2Code]);

  useEffect(() => {
    retryCountRef.current = retryCount;
  }, [retryCount]);


  // Monitor messages for streaming D2 code extraction
  useEffect(() => {
    if (messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'assistant') return;
    
    // Get the current streaming text from the last assistant message
    const textParts = lastMessage.parts.filter((part: Record<string, unknown>) => part.type === 'text');
    const currentText = textParts.map((part: Record<string, unknown>) => typeof part.text === 'string' ? part.text : JSON.stringify(part.text)).join('');
    
    // Check if this is different from our last processed text
    if (currentText !== streamingMessageText) {
      setStreamingMessageText(currentText);
      
      // Check if there's D2 code in the current streaming text
      if (currentText) {
        
        // Find the last newline in currentText to avoid partial lines during streaming
        const lastNewlineIndex = currentText.lastIndexOf('\n');
        const textUpToLastNewline = lastNewlineIndex >= 0 ? currentText.substring(0, lastNewlineIndex + 1) : '';
        
        // Extract D2 code by finding ```d2 block (complete or incomplete) up to last newline
        const d2Match = textUpToLastNewline.match(/```d2\n([\s\S]*?)(?:\n```|$)/);
        
        let extractedD2Code = '';
        if (d2Match) {
          extractedD2Code = d2Match[1];
        }

        if (extractedD2Code.trim()) {
          
          setStreamingD2Code(extractedD2Code);
          setIsStreamingD2(true);
          
          if ( extractedD2Code.endsWith('\n')) {
          // Check if D2 code is complete (all blocks properly closed)
            const isComplete = isD2CodeComplete(extractedD2Code);
            if (isComplete) {
              renderD2WithTerrastruct(extractedD2Code);
            }
          }
          
          // Auto-switch to canvas view when D2 streaming starts to show live rendering
          if (viewMode !== "canvas") {
            setViewMode("canvas");
          }
          
          // Auto-scroll to bottom of code view when D2 code is streaming
          setTimeout(() => {
            if (codeViewRef.current) {
              codeViewRef.current.scrollTop = codeViewRef.current.scrollHeight;
            }
          }, 50);
          
        } else {
          // No D2 code found, reset streaming state if we were streaming
          console.log('🔄 No D2 code matches found in current text');
          if (isStreamingD2) {
            console.log('🔄 Resetting isStreamingD2 to false');
            setIsStreamingD2(false);
            setStreamingD2Html("");
          }
        }
      }
    }
  }, [messages, streamingMessageText, isStreamingD2, viewMode, renderD2WithTerrastruct]);

  // Function to create diagram using MCP tool
  const createDiagramWithMCP = useCallback(async (d2Code: string) => {
    
    if (mcpToolsRef.current.length === 0) {
      console.log('MCP tools not available, skipping diagram creation');
      return;
    }

    try {
      // Check if we have a d2_create tool
      const d2CreateTool = mcpToolsRef.current.find(tool => tool.name === 'd2_create');
      if (!d2CreateTool) {
        console.log('d2_create tool not available');
        return;
      }

      // Log if we're replacing an existing diagram
      const oldDiagramId = currentDiagramId;
      if (oldDiagramId) {
        console.log(`🔄 Replacing existing diagram (ID: ${oldDiagramId}) with new diagram`);
      }

      // First, save the diagram to the database to get proper IDs
      console.log('💾 Creating new diagram in database first...');
      
      const title = lastUserPrompt.length > 50 ? 
        lastUserPrompt.substring(0, 47) + '...' : 
        lastUserPrompt || 'AI Generated Diagram';

      const result = await saveDiagramAndRevisionAndConversationAction({
        // Diagram data - create new diagram
        diagramId: undefined, // Create new diagram
        title,
        d2Code,
        changeComment: 'Initial creation from AI chat (MCP)',
        workspaceId: undefined, // Will use default workspace
        
        // Conversation data
        prompt: lastUserPrompt,
        inputTokens: undefined,
        outputTokens: undefined,
        totalTokens: undefined,
        costInCredits: undefined,
        costInUsd: undefined,
        processingTime: undefined,
        errorMessage: undefined
      });

      if (!result.success || !result.data) {
        throw new Error(`Failed to save diagram to database: ${result.error}`);
      }

      const { diagram } = result.data;
      const latestRevision = diagram.revisions[0]; // Latest revision is first due to desc order
      
      console.log('✅ Diagram saved to database!');
      console.log('Diagram ID:', diagram.id);
      console.log('Latest Revision ID:', latestRevision.id);

      // Now call the d2_create MCP tool with the revision ID
      const createResponse = await fetch('/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'callTool',
          toolName: 'd2_create',
          arguments: {
            id: latestRevision.id, // Use revision ID instead of diagram ID
            content: d2Code
          }
        }),
      });

      if (!createResponse.ok) {
        throw new Error(`Failed to create diagram with MCP: ${createResponse.status}`);
      }

      const createResult = await createResponse.json();

      console.log('✅ New diagram created with MCP successfully!');
      console.log('Result:', createResult);

      // Store new diagram_id in state (this discards the old one)
      setCurrentDiagramId(latestRevision.id); // Store revision ID instead of diagram ID
      diagramIdRef.current = latestRevision.id;

      console.log('New diagram revision ID stored:', latestRevision.id);
      if (oldDiagramId) {
        console.log(`✅ Old diagram (${oldDiagramId}) discarded, using new diagram revision (${latestRevision.id}) going forward`);
      }
    } catch (error) {
      console.error('❌ Error creating diagram with MCP:', error);
    }
  }, [currentDiagramId, lastUserPrompt]);

  // Handle MCP connection after diagram compilation
  useEffect(() => {
    // If we have compiled D2 code but no diagram ID yet, and MCP tools are now available,
    // create the diagram with MCP
    if (currentD2Code && !currentDiagramId && mcpToolsRef.current.length > 0) {
      console.log('MCP tools available, creating diagram for compiled D2 code...');
      createDiagramWithMCP(currentD2Code);
    }
  }, [mcpTools, currentD2Code, currentDiagramId, createDiagramWithMCP]);

  // Add local state for input handling since the new API doesn't provide these
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";
  
  // File upload state
  const [files, setFiles] = useState<FileList | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Monitor when streaming should end (when LLM response is complete)
  useEffect(() => {
    // If we're not loading and we were streaming, reset the streaming state
    // BUT keep streaming active if we have rendered SVG content to display
    if (!isLoading && isStreamingD2 && !streamingD2Html) {
      setIsStreamingD2(false);
    }
  }, [isLoading, isStreamingD2, streamingD2Html]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !files?.length) return;
    
    // Track the user prompt for database saving
    setLastUserPrompt(input.trim());
    
    sendMessage({ 
      text: input,
      files: files
    });
    
    setInput("");
    setFiles(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const append = useCallback(async (message: { role: "user"; content: string }) => {
    // Only track user prompts that are not auto-fix messages
    if (!message.content.startsWith('[AUTO_ERROR_FIX]')) {
      setLastUserPrompt(message.content);
    }
    
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: message.content }]
    });
  }, [sendMessage]);

  // Zoom control functions
  const minScale = 0.01;
  const maxScale = 10;
  const zoomStep = 0.2;

  const updateZoomTransform = useCallback(() => {
    if (svgWrapperRef.current) {
      const transformValue = `translate(${zoomTranslateX}px, ${zoomTranslateY}px) scale(${zoomScale})`;
      svgWrapperRef.current.style.transform = transformValue;
    }
  }, [zoomScale, zoomTranslateX, zoomTranslateY]);

  const setZoom = useCallback((newScale: number) => {
    const clampedScale = Math.max(minScale, Math.min(maxScale, newScale));
    setZoomScale(clampedScale);
  }, []);

  const zoomIn = useCallback(() => {
    setZoom(zoomScale + zoomStep);
  }, [zoomScale, setZoom]);

  const zoomOut = useCallback(() => {
    setZoom(zoomScale - zoomStep);
  }, [zoomScale, setZoom]);

  const fitToPage = useCallback(() => {
    if (!diagramContainerRef.current || !svgWrapperRef.current) return;
    
    const container = diagramContainerRef.current;
    const svgElement = svgWrapperRef.current.querySelector('svg');
    if (!svgElement) return;

    try {
      const containerRect = container.getBoundingClientRect();
      const svgRect = svgElement.getBBox();
      
      
      const containerWidth = containerRect.width - 80; // padding (40px on each side)
      const containerHeight = containerRect.height - 80; // padding (40px on each side)
      
      const scaleX = containerWidth / svgRect.width;
      const scaleY = containerHeight / svgRect.height;
      
      // Match working example exactly - limit to 100% max
      const calculatedScale = Math.min(scaleX, scaleY);
      const newScale = Math.min(calculatedScale, 1); // Don't zoom in beyond 100%
      
      // Calculate centering offset for the scaled SVG
      const scaledWidth = svgRect.width * newScale;
      const scaledHeight = svgRect.height * newScale;
      const centerX = (containerRect.width - scaledWidth) / 2;
      const centerY = (containerRect.height - scaledHeight) / 2;
      
      setZoomTranslateX(Math.max(0, centerX));
      setZoomTranslateY(Math.max(0, centerY));
      setZoomScale(newScale);
      
      // Debug: Check if SVG exists and is visible
      setTimeout(() => {
        const svgElement = svgWrapperRef.current?.querySelector('svg');
        const wrapperElement = svgWrapperRef.current;
        const containerElement = diagramContainerRef.current;
        
      }, 100);
    } catch (error) {
      resetZoom();
    }
  }, []);

  const resetZoom = useCallback(() => {
    setZoomScale(1);
    setZoomTranslateX(0);
    setZoomTranslateY(0);
  }, []);

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -zoomStep : zoomStep;
    setZoom(zoomScale + delta);
  }, [zoomScale, setZoom]);

  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    setLastMouseX(clientX);
    setLastMouseY(clientY);
    
    if (svgWrapperRef.current) {
      svgWrapperRef.current.style.cursor = 'grabbing';
    }
    
    e.preventDefault();
  }, []);

  const handleDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging || !diagramContainerRef.current || !svgWrapperRef.current) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - lastMouseX;
    const deltaY = clientY - lastMouseY;

    // Calculate new positions with boundaries
    const newTranslateX = zoomTranslateX + deltaX;
    const newTranslateY = zoomTranslateY + deltaY;

    // Get container and SVG dimensions for boundary calculation
    const containerRect = diagramContainerRef.current.getBoundingClientRect();
    const svgElement = svgWrapperRef.current.querySelector('svg');
    
    if (svgElement) {
      const svgRect = svgElement.getBBox();
      const scaledWidth = svgRect.width * zoomScale;
      const scaledHeight = svgRect.height * zoomScale;
      
      // Define boundaries - keep at least 100px of the diagram visible
      const minVisibleSize = 100;
      const maxTranslateX = containerRect.width - minVisibleSize;
      const minTranslateX = -(scaledWidth - minVisibleSize);
      const maxTranslateY = containerRect.height - minVisibleSize;
      const minTranslateY = -(scaledHeight - minVisibleSize);
      
      // Apply constraints
      const constrainedX = Math.max(minTranslateX, Math.min(maxTranslateX, newTranslateX));
      const constrainedY = Math.max(minTranslateY, Math.min(maxTranslateY, newTranslateY));
      
      setZoomTranslateX(constrainedX);
      setZoomTranslateY(constrainedY);
    } else {
      // Fallback if SVG not found
      setZoomTranslateX(newTranslateX);
      setZoomTranslateY(newTranslateY);
    }

    setLastMouseX(clientX);
    setLastMouseY(clientY);
  }, [isDragging, zoomTranslateX, zoomTranslateY, zoomScale, lastMouseX, lastMouseY]);

  const endDrag = useCallback(() => {
    setIsDragging(false);
    if (svgWrapperRef.current) {
      svgWrapperRef.current.style.cursor = 'grab';
    }
  }, []);

  // Update transform when zoom values change
  useEffect(() => {
    updateZoomTransform();
  }, [updateZoomTransform]);

  // Reset zoom to original size when new SVG is compiled
  useEffect(() => {
    if (compiledSvg) {
      // Start at original size (100%), not auto-fit
      setZoomScale(1);
      setZoomTranslateX(0);
      setZoomTranslateY(0);
    }
  }, [compiledSvg]);

  // Add event listeners for drag and wheel
  useEffect(() => {
    const container = diagramContainerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => handleDrag(e);
    const handleMouseUp = () => endDrag();
    const handleTouchMove = (e: TouchEvent) => handleDrag(e);
    const handleTouchEnd = () => endDrag();
    const handleWheelEvent = (e: WheelEvent) => handleWheel(e);

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('wheel', handleWheelEvent);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheelEvent);
    };
  }, [handleDrag, endDrag, handleWheel]);

  const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false) => {
    if (!d2Code.trim()) return;
    
    setCompilationError("");
    
    try {
      console.log('🔧 Starting client-side D2 compilation...');
      const result: D2CompilationResult = await compileD2ClientSide(d2Code);

      if (result.svg) {
        setCompiledSvg(result.svg);
        setViewMode("canvas");
        // Reset retry count on successful compilation
        setRetryCount(0);
        setIsAutoFixingError(false); // Clear auto-fixing state on success
        
        // Note: Diagram creation with MCP will be handled by useEffect when MCP tools become available
        console.log('Client-side D2 compilation successful, diagram creation will be handled by MCP when tools are available');
        
      } else {
        const errorMessage = result.error || 'Unknown compilation error';
        console.error("D2 compilation error:", errorMessage);
        
        console.log("RETRY COUNT BEFORE: ", retryCountRef.current);
        // Only retry if this is LLM-generated code and we haven't exceeded max retries
        if (isFromLLM && retryCountRef.current < MAX_LLM_D2_CODE_RETRY) {
          console.log(`D2 compilation failed (attempt ${retryCountRef.current + 1}/${MAX_LLM_D2_CODE_RETRY}). Requesting LLM to fix the error.`);
          
          // Set auto-fixing state to show "Automatically fixing errors" in canvas
          setIsAutoFixingError(true);
          setCompilationError(""); // Clear any previous compilation error
          
          
          // Increment retry count
          setRetryCount(prev => {
            const newRetryCount = prev + 1;
            console.log("RETRY COUNT AFTER: ", newRetryCount);
            return newRetryCount;
          });
          
          // Send error back to LLM for correction (but don't show in chat)
          const llmErrorMessage = `[AUTO_ERROR_FIX] The D2 code you just generated has a compilation error. Please fix it and provide the corrected D2 code.

Error: ${errorMessage}

Please analyze the error and provide a corrected version of the D2 code.`;

          // Use append to add a user message asking for correction
          // Don't update lastUserPrompt for auto-fix messages as they should use the original prompt
          await append({
            role: "user",
            content: llmErrorMessage
          });
        } else if (isFromLLM && retryCountRef.current >= MAX_LLM_D2_CODE_RETRY) {
          // Max retries reached, show error and ask user to manually edit
          setIsAutoFixingError(false);
          setCompilationError(`I couldn't automatically fix the diagram code. You can Rephrase your request to make a simpler diagram
or Switch to Code view to manually edit the D2 code`);
          console.error(`Max retries (${MAX_LLM_D2_CODE_RETRY}) reached for D2 compilation. Error:`, errorMessage);
        } else {
          // This is user-edited code or not from LLM, just show the error
          setIsAutoFixingError(false);
          setCompilationError(errorMessage);
          console.error("D2 compilation error (user-edited code):", errorMessage);
        }
      }
    } catch (error) {
      const errorMessage = "Failed to compile D2 code on client side";
      setCompilationError(errorMessage);
      setIsAutoFixingError(false);
      console.error("Client-side compilation error:", error);
    } finally {
      // Compilation complete
    }
  }, [append]);

  const handleCodeChange = (newCode: string) => {
    setEditableD2Code(newCode);
    setHasUnsavedChanges(newCode !== currentD2Code);
  };

  const saveD2Code = useCallback(async () => {
    if (!hasUnsavedChanges) return;
    
    setIsSaving(true);
    try {
      // Update the current code
      setCurrentD2Code(editableD2Code);
      setHasUnsavedChanges(false);
      
      // Automatically compile the new code (pass false since this is user-saved code)
      await compileD2Code(editableD2Code, false);
      
      // Create new diagram with MCP using the edited D2 code
      // This will discard the old diagram ID and create a new one
      if (mcpToolsRef.current.length > 0) {
        console.log('User edited and saved D2 code, creating new diagram with MCP...');
        await createDiagramWithMCP(editableD2Code);
      }
      
      // Save user-edited code to database
      if (lastUserPrompt) {
        // Create a mock message for user-edited content
        const mockMessage: CustomUIMessage = {
          id: `user-edit-${Date.now()}`,
          role: 'assistant',
          parts: [],
          metadata: {
            sequenceId: Date.now(),
            hasD2Code: true
          }
        };
        
        saveDiagramToDatabase(editableD2Code, mockMessage, lastUserPrompt + ' (user edited)', D2CodeSource.TEXT_MARKDOWN_BLOCK)
          .catch(error => console.error('Background database save failed:', error));
      }
    } catch (error) {
      console.error("Failed to save D2 code:", error);
    } finally {
      setIsSaving(false);
    }
  }, [hasUnsavedChanges, editableD2Code, compileD2Code, createDiagramWithMCP]);

  const copyD2Code = async () => {
    const codeToCopy = viewMode === "code" ? editableD2Code : currentD2Code;
    if (!codeToCopy) return;
    
    try {
      await navigator.clipboard.writeText(codeToCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error("Failed to copy D2 code:", error);
    }
  };

  const exportSvg = () => {
    if (!compiledSvg) return;

    // Create a Blob with the SVG content
    const blob = new Blob([compiledSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    
    // Create a temporary download link
    const link = document.createElement("a");
    link.href = url;
    link.download = `diagram-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL
    URL.revokeObjectURL(url);
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Add keyboard shortcut for saving
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (viewMode === "code" && hasUnsavedChanges) {
          saveD2Code();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, hasUnsavedChanges, saveD2Code]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !files?.length) return;
    handleSubmit(e);
  };

  // File handling functions
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(e.target.files);
    }
  };

  const removeFile = (index: number) => {
    if (!files) return;
    const newFiles = Array.from(files);
    newFiles.splice(index, 1);
    
    // Create new FileList
    const dt = new DataTransfer();
    newFiles.forEach(file => dt.items.add(file));
    setFiles(dt.files.length > 0 ? dt.files : undefined);
    
    if (fileInputRef.current && dt.files.length === 0) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };







  // User is already the correct Supabase User type

  return (
    <div className="flex h-screen bg-gray-50 flex-col">
      {/* Header */}
      <Header 
        user={user} 
        title="AI Diagram Chat" 
        showBackButton={true} 
        backHref="/" 
      />
      
      <div className="flex flex-1">
        {/* Left Panel - Chat Interface */}
        <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
          {/* Chat subheader */}
          <div className="bg-gray-50 border-b border-gray-200 p-3 flex items-center justify-between">
            <p className="text-sm text-gray-600">Describe your system and get diagrams</p>
            <button
              onClick={() => window.location.reload()}
              className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
              title="Start new conversation"
            >
              <RotateCcw className="w-4 h-4 text-gray-600" />
            </button>
          </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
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
                    <li>&quot;Create a diagram for user calling API which executes database query &quot;</li>
                    <li>&quot;Create a simple diagram to explain binary search algorithm&quot;</li>
                    <li>&quot;Create a diagram from uploaded image&quot;</li>
                  </ul>
                </div>
              </div>
              

            </div>
          )}

          {messages
            .filter((message) => {
              // Filter out auto error fix messages from display
              if (message.role === "user") {
                const textContent = message.parts
                  .filter(part => part.type === 'text')
                  .map(part => typeof part.text === 'string' ? part.text : JSON.stringify(part.text))
                  .join('');
                return !textContent.startsWith('[AUTO_ERROR_FIX]');
              }
              return true;
            })
            .map((message) => (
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
                            <img 
                              src={filePart.url} 
                              alt={filePart.filename || 'Uploaded image'}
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
                
                {/* Display tool calls */}
                {message.role === 'assistant' && renderToolCalls(message)}
                
                {/* Display metadata for assistant messages */}
                {message.role === 'assistant' && renderMessageMetadata(message)}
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

          <div ref={chatEndRef} />
        </div>

        {/* Chat Input */}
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
                      onClick={() => removeFile(index)}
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
            onChange={handleFileChange}
            multiple
            accept="image/*,.pdf,.txt,.md,.doc,.docx"
            className="hidden"
          />
          
          <form onSubmit={handleFormSubmit} className="flex space-x-2">
            <button
              type="button"
              onClick={triggerFileInput}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Attach files (images, PDFs, documents)"
            >
              <Paperclip className="w-5 h-5 text-gray-600" />
            </button>
            <textarea
              value={input}
              onChange={handleInputChange}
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
      </div>

      {/* Right Panel - Canvas/Code View */}
      <div className="w-2/3 flex flex-col">
        {/* Canvas Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {viewMode === "canvas" ? "Diagram Canvas" : "D2 Code"}
            </h2>
            {viewMode === "code" && (
              <a
                href="https://d2lang.com/tour/hello-world/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                title="D2 Language Specification"
              >
                D2 Language Reference
              </a>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {/* Action Buttons */}
            {currentD2Code && (
              <>
                {/* Save Button - only show in code view */}
                {viewMode === "code" && (
                  <button
                    onClick={saveD2Code}
                    disabled={!hasUnsavedChanges || isSaving}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1 ${
                      hasUnsavedChanges && !isSaving
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-gray-100 text-gray-400 cursor-not-allowed"
                    }`}
                    title={hasUnsavedChanges ? "Save changes and compile" : "No changes to save"}
                  >
                    {isSaving ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                    ) : (
                      <Save className="w-3 h-3" />
                    )}
                    <span>{isSaving ? "Saving..." : "Save"}</span>
                  </button>
                )}
                <button
                  onClick={copyD2Code}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Copy D2 Code"
                >
                  <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-600' : 'text-gray-600'}`} />
                </button>
                {compiledSvg && (
                  <button
                    onClick={exportSvg}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Export as SVG"
                  >
                    <Download className="w-4 h-4 text-gray-600" />
                  </button>
                )}
              </>
            )}
            
            
            <div className="w-px h-6 bg-gray-300" />
            
            {/* View Mode Buttons */}
            <button
              onClick={() => setViewMode("canvas")}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === "canvas"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Eye className="w-4 h-4 inline mr-1" />
              Canvas
            </button>
            <button
              onClick={() => setViewMode("code")}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === "code"
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Code className="w-4 h-4 inline mr-1" />
              Code
              {isStreamingD2 && (
                <div className="inline-block ml-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              )}
            </button>
          </div>
        </div>

        {/* Canvas/Code Content */}
        <div className="flex-1 bg-gray-50" style={{ height: 'calc(100vh - 73px)' }}>
          {viewMode === "canvas" ? (
            <div className="w-full h-full p-4">
              {isAutoFixingError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center max-w-md">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                      <div className="flex items-center justify-center mb-3">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-yellow-200 border-t-yellow-600"></div>
                      </div>
                      <h3 className="text-yellow-800 font-medium mb-2">Automatically fixing errors</h3>
                      <p className="text-yellow-600 text-sm">I found a small problem and I&apos;m working on fixing it for you...</p>
                    </div>
                  </div>
                </div>
              ) : compilationError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center max-w-md">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h3 className="text-red-800 font-medium mb-2">Can&apos;t fix diagram</h3>
                      <p className="text-red-600 text-sm">{compilationError}</p>
                    </div>
                  </div>
                </div>
              ) : isStreamingD2 ? (
                <div className="bg-white overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
                  <div className="w-full h-full overflow-auto p-4">
                    {streamingD2Html && (
                      <div 
                        className="streaming-d2-content flex justify-center"
                        style={{
                          display: 'block',
                          width: '100%',
                          height: 'auto',
                          overflow: 'visible'
                        }}
                        dangerouslySetInnerHTML={{ __html: typeof streamingD2Html === 'string' ? streamingD2Html : '' }}
                      />
                    )}
                  </div>
                </div>
              ) : compiledSvg ? (
                <div className="bg-white overflow-hidden relative" style={{ height: 'calc(100% - 2rem)' }}>
                  
                  {/* SVG Container - Match working example structure */}
                  <div 
                    ref={diagramContainerRef}
                    className="svg-container"
                    style={{
                      flex: 1,
                      overflow: 'visible',
                      position: 'relative',
                      background: 'white',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'flex-start',
                      height: 'calc(100% - 60px)',
                      minHeight: '400px',
                      padding: '20px'
                    }}
                    onDoubleClick={fitToPage}
                  >
                    <div 
                      ref={svgWrapperRef}
                      className="svg-wrapper"
                      style={{
                        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: isDragging ? 'grabbing' : 'grab',
                        transformOrigin: 'top left',
                        width: 'fit-content',
                        height: 'fit-content'
                      }}
                      onMouseDown={startDrag}
                      onTouchStart={startDrag}
                    >
                      <div 
                        style={{
                          display: 'block'
                        }}
                        dangerouslySetInnerHTML={{ 
                          __html: (() => {
                            // Ensure compiledSvg is a string before calling replace
                            if (typeof compiledSvg !== 'string' || !compiledSvg) {
                              return '';
                            }
                            
                            let modifiedSvg = compiledSvg
                              // Remove preserveAspectRatio but extract viewBox dimensions to set explicit width/height
                              .replace(/preserveAspectRatio="[^"]*"/g, '');
                            
                            // Extract viewBox dimensions and set explicit width/height
                            const viewBoxMatch = modifiedSvg.match(/viewBox="([^"]*)"/);
                            if (viewBoxMatch) {
                              const viewBoxValues = viewBoxMatch[1].split(' ');
                              const width = viewBoxValues[2];
                              const height = viewBoxValues[3];
                              modifiedSvg = modifiedSvg.replace(
                                /<svg([^>]*)>/,
                                `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none;">`
                              );
                            } else {
                              modifiedSvg = modifiedSvg.replace(
                                /<svg([^>]*)>/,
                                '<svg$1 style="display: block; max-width: none; max-height: none;">'
                              );
                            }
                            return modifiedSvg;
                          })()
                        }}
                      />
                    </div>
                    
                    {/* Zoom Controls - Bottom Right */}
                    <div className="absolute bottom-4 right-4 flex flex-col gap-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2">
                      <button
                        onClick={zoomIn}
                        disabled={zoomScale >= maxScale}
                        className="w-10 h-10 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed border border-gray-200 rounded-md flex items-center justify-center transition-all"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-4 h-4 text-gray-700" />
                      </button>
                      <button
                        onClick={zoomOut}
                        disabled={zoomScale <= minScale}
                        className="w-10 h-10 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed border border-gray-200 rounded-md flex items-center justify-center transition-all"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-4 h-4 text-gray-700" />
                      </button>
                      <button
                        onClick={fitToPage}
                        className="w-10 h-10 bg-white hover:bg-gray-50 border border-gray-200 rounded-md flex items-center justify-center transition-all"
                        title="Fit to Page"
                      >
                        <Maximize className="w-4 h-4 text-gray-700" />
                      </button>
                      <button
                        onClick={resetZoom}
                        className="w-10 h-10 bg-white hover:bg-gray-50 border border-gray-200 rounded-md flex items-center justify-center transition-all"
                        title="Reset Zoom"
                      >
                        <RotateCw className="w-4 h-4 text-gray-700" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Eye className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500">Your diagram will appear here</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 h-full">
              {currentD2Code || streamingD2Code || isStreamingD2 ? (
                <div className="bg-gray-900 rounded-lg h-full overflow-hidden relative flex flex-col">
                  {/* Header with streaming indicator */}
                  {isStreamingD2 && (
                    <div className="bg-blue-600 text-blue-100 px-3 py-1 text-xs font-medium flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-100"></div>
                      <span>Streaming D2 code...</span>
                    </div>
                  )}
                  
                  {/* Header with unsaved changes indicator */}
                  {hasUnsavedChanges && !isStreamingD2 && (
                    <div className="bg-yellow-600 text-yellow-100 px-3 py-1 text-xs font-medium">
                      Unsaved changes - Click Save to compile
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
                        onChange={(e) => handleCodeChange(e.target.value)}
                        className="w-full h-full bg-transparent text-green-400 text-sm font-mono resize-none border-none outline-none p-4 pr-12"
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
                    
                    {/* Copy button overlay */}
                    <div className="absolute top-3 right-3 z-10">
                      <button
                        onClick={copyD2Code}
                        className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                        title="Copy D2 Code"
                      >
                        <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-400' : 'text-gray-400'}`} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Code className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500">D2 code will appear here</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}