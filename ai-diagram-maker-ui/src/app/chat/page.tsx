"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Code, Eye, ArrowLeft, Paperclip, RotateCcw, Copy, Download, ZoomIn, ZoomOut, Save, Server } from "lucide-react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Client } from "@modelcontextprotocol/sdk/client";
import { Streamdown } from "streamdown";
import { 
  connectToMCPServer, 
  listMCPTools, 
  loadCachedMCPTools, 
  saveMCPToolsToCache,
  MCPTool,
  MCP_SERVER_URL 
} from "@/lib/mcp-utils";

// Maximum number of times to retry D2 code generation when LLM-generated code fails compilation
const MAX_LLM_D2_CODE_RETRY = parseInt(process.env.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY || "3");





export default function ChatPage() {
  const [viewMode, setViewMode] = useState<"canvas" | "code">("canvas");
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [editableD2Code, setEditableD2Code] = useState<string>("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [isCompiling, setIsCompiling] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [compilationError, setCompilationError] = useState<string>("");
  const [zoomLevel, setZoomLevel] = useState<number>(5);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  
  // Retry mechanism state
  const [retryCount, setRetryCount] = useState<number>(0);
  
  // Streaming D2 code state
  const [streamingD2Code, setStreamingD2Code] = useState<string>("");
  const [isStreamingD2, setIsStreamingD2] = useState<boolean>(false);
  const [streamingMessageText, setStreamingMessageText] = useState<string>("");
  const [streamingD2Html, setStreamingD2Html] = useState<string>("");
  const [isRenderingStreamingD2, setIsRenderingStreamingD2] = useState<boolean>(false);
  const [lastRenderedD2Code, setLastRenderedD2Code] = useState<string>("");


  
  // MCP integration state
  const [mcpTools, setMcpTools] = useState<MCPTool[]>([]);
  const [mcpClient, setMcpClient] = useState<Client | null>(null);
  
  // Diagram management state
  const [currentDiagramId, setCurrentDiagramId] = useState<string>("");
  
  // Refs to store current values for the transport body function
  const mcpToolsRef = useRef<MCPTool[]>([]);
  const diagramIdRef = useRef<string>("");
  const mcpClientRef = useRef<Client | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);
  const codeViewRef = useRef<HTMLDivElement>(null);

  // Function to connect to MCP server and list available tools
  const connectToMCPServerAndListTools = useCallback(async () => {
    try {
      console.log(`Connecting to MCP server at ${MCP_SERVER_URL}...`);
      
      // Connect to MCP server
      const client = await connectToMCPServer();
      if (!client) {
        throw new Error('Failed to connect to MCP server');
      }
      
      // Only list tools if we don't already have them cached
      if (mcpTools.length === 0) {
        const toolList = await listMCPTools(client);
        
        if (toolList.length > 0) {
          setMcpTools(toolList);
          saveMCPToolsToCache(toolList);
        } else {
          console.log('No tools found on the MCP server.');
        }
      } else {
        console.log('Using cached MCP tools, skipping tool listing');
      }
      
      setMcpClient(client);
      mcpClientRef.current = client;
        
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

    // Always connect to MCP server on component mount
    connectToMCPServerAndListTools();
  }, [connectToMCPServerAndListTools]);

  // Cleanup MCP connection on component unmount
  useEffect(() => {
    return () => {
      if (mcpClient) {
        mcpClient.close().catch(error => {
          console.error('Error closing MCP client on unmount:', error);
        });
      }
    };
  }, [mcpClient]);

  // Helper function to process extracted D2 code
  const processD2Code = (d2Code: string, source: string) => {
    console.log(`Extracted D2 code from ${source}:`, d2Code);
    setCurrentD2Code(d2Code);
    setEditableD2Code(d2Code);
    setHasUnsavedChanges(false);
    setRetryCount(0); // Reset retry count for new LLM-generated code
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

  // Function to render D2 code using terrastruct/d2
  const renderD2WithTerrastruct = useCallback(async (d2Code: string) => {
    console.log('🔥 STREAMING D2 FUNCTION CALLED - d2Code length:', d2Code.length);
    console.log('🔥 d2Code preview:', d2Code.substring(0, 100));
    
    if (!d2Code.trim()) {
      console.log('🔥 Empty d2Code, clearing streamingD2Html');
      setStreamingD2Html("");
      return;
    }

    setIsRenderingStreamingD2(true);
    try {
      console.log('🎨 Making fetch request to /api/partial-render-d2');
      const response = await fetch("/api/partial-render-d2", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ d2Code }),
      });

      console.log('🎨 Response status:', response.status, 'ok:', response.ok);
      const result = await response.json();
      console.log('🎨 Full API response:', JSON.stringify(result, null, 2));

      if (response.ok && result.svg) {
        console.log('🎨 API Response - Success:', result.success, 'SVG Length:', result.svg.length);
        
        if (result.success === true) {
          console.log('✅ SUCCESS CASE - Rendering SVG');
          console.log('🎨 SVG type:', typeof result.svg);
          console.log('🎨 SVG preview:', result.svg.substring(0, 200));
          console.log('🎨 SVG ends with:', result.svg.substring(result.svg.length - 50));
          console.log('🎨 SVG contains <svg>:', result.svg.includes('<svg'));
          console.log('🎨 SVG contains </svg>:', result.svg.includes('</svg>'));
          // Force streaming state to true to ensure container renders
          if (!isStreamingD2) {
            console.log('🎨 Forcing isStreamingD2 to true for SVG display');
            setIsStreamingD2(true);
          }
          
          setStreamingD2Html(result.svg);
          console.log('🎨 streamingD2Html state updated with SUCCESS SVG');
          
          // Log current state values immediately
          console.log('🎨 IMMEDIATE STATE CHECK:');
          console.log('🎨 - isStreamingD2:', isStreamingD2);
          console.log('🎨 - viewMode:', viewMode);
          console.log('🎨 - isLoading:', isLoading);
          console.log('🎨 - streamingD2Html length:', result.svg.length);
          
          // Check if DOM element exists and has content (longer delay for React re-render)
          setTimeout(() => {
            const streamingElement = document.querySelector('.streaming-d2-content');
            console.log('🎨 DOM element found:', !!streamingElement);
            console.log('🎨 DOM innerHTML length:', streamingElement?.innerHTML?.length || 0);
            console.log('🎨 DOM innerHTML preview:', streamingElement?.innerHTML?.substring(0, 100) || 'empty');
            
            // Check debug info from the yellow debug box
            const debugInfo = document.querySelector('.bg-yellow-50');
            if (debugInfo) {
              console.log('🎨 Debug info found, content:', debugInfo.textContent);
            } else {
              console.log('🎨 Debug info box not found - streaming container not rendered');
            }
            
            // Check if we're in canvas view
            const canvasView = document.querySelector('[data-testid="canvas-view"]') || 
                              document.querySelector('.bg-white.overflow-hidden');
            console.log('🎨 Canvas view container found:', !!canvasView);
          }, 300);
        } else {
          console.log('❌ FAILURE CASE - NOT rendering SVG to avoid overwriting success');
          console.log('🎨 Error:', result.error);
          // Don't update streamingD2Html to preserve any successful render
        }
      } else {
        console.log('🎨 Response not ok or no SVG:', { ok: response.ok, hasSvg: !!result.svg });
        setStreamingD2Html("");
      }
    } catch (error) {
      console.error("Failed to render D2 with terrastruct:", error);
      setStreamingD2Html("");
    } finally {
      setIsRenderingStreamingD2(false);
    }
  }, []);

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => {
        console.log('Body function called with mcpToolsRef:', mcpToolsRef.current);
        console.log('Body function mcpToolsRef length:', mcpToolsRef.current.length);
        console.log('Current diagram ID:', diagramIdRef.current);
        return {
          mcpTools: mcpToolsRef.current, // Pass MCP tools to the API
          diagramId: diagramIdRef.current, // Pass current diagram ID
        };
      },
    }),
    onFinish: ({ message }) => {
      console.log("Message:", message);
      
      // Reset streaming state
      setIsStreamingD2(false);
      setStreamingMessageText("");
      setStreamingD2Html("");
      
      // Check for D2 code in Oracle API tool call results
      const oracleToolTypes = [
        'tool-d2_oracle_set',
        'tool-d2_oracle_delete', 
        'tool-d2_oracle_move',
        'tool-d2_oracle_rename'
      ];
      
      for (const toolType of oracleToolTypes) {
        const toolParts = message.parts.filter((part: Record<string, unknown>) => part.type === toolType);
        for (const toolPart of toolParts) {
          const toolPartWithOutput = toolPart as Record<string, unknown>;
          const output = toolPartWithOutput.output as Record<string, unknown>;
          if (output?.success === true && output?.d2Code) {
            processD2Code(output.d2Code as string, `${toolType} result`);
            setStreamingD2Code(""); // Clear streaming code
            // Auto-switch to canvas view when D2 code processing completes
            setViewMode("canvas");
            return; // Exit early if we found D2 code in tool results
          }
        }
      }
      
      // Check if we have streaming D2 code to process
      if (streamingD2Code.trim()) {
        processD2Code(streamingD2Code, "streamed D2 code");
        setStreamingD2Code(""); // Clear streaming code after processing
        // Auto-switch to canvas view when D2 code processing completes
        setViewMode("canvas");
        return;
      }
      
      // Fallback: Find text parts in the message and extract D2 code from markdown blocks
      const textParts = message.parts.filter((part: Record<string, unknown>) => part.type === 'text');
      const fullText = textParts.map((part: Record<string, unknown>) => part.text as string).join('');
      const d2CodeMatch = fullText.match(/```d2\n([\s\S]*?)\n```/);
      if (d2CodeMatch) {
        processD2Code(d2CodeMatch[1], "text markdown block");
        // Auto-switch to canvas view when D2 code processing completes
        setViewMode("canvas");
      }
    },
  });

  // Update refs whenever state changes
  useEffect(() => {
    mcpToolsRef.current = mcpTools;
    console.log('Updated mcpToolsRef:', mcpTools);
    console.log('mcpToolsRef length:', mcpTools.length);
  }, [mcpTools]);

  useEffect(() => {
    diagramIdRef.current = currentDiagramId;
    console.log('Updated diagramIdRef:', currentDiagramId);
  }, [currentDiagramId]);

  // D2 code completeness checker
  const isD2CodeComplete = (d2Code: string): boolean => {
    let braceCount = 0;
    let inPipeBlock = false;
    let pipeBlockDelimiter = '';
    let pipeBlockStart = -1;
    
    const lines = d2Code.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for pipe block start (|+lang format, supporting multiple pipes)
      const pipeStartMatch = line.match(/:\s*(\|+)(\w+)?\s*$/);
      if (pipeStartMatch && !inPipeBlock) {
        inPipeBlock = true;
        pipeBlockDelimiter = pipeStartMatch[1]; // Store the exact pipe sequence (|, ||, |||, etc.)
        pipeBlockStart = i;
        console.log('🔍 Pipe block started at line', i + 1, 'with delimiter:', pipeBlockDelimiter, 'lang:', pipeStartMatch[2] || 'none');
        continue;
      }
      
      // Check for pipe block end (matching delimiter)
      if (inPipeBlock && line.trim() === pipeBlockDelimiter) {
        inPipeBlock = false;
        console.log('🔍 Pipe block ended at line', i + 1, 'with delimiter:', pipeBlockDelimiter);
        pipeBlockDelimiter = '';
        continue;
      }
      
      // Skip processing if we're inside a pipe block
      if (inPipeBlock) {
        continue;
      }
      
      // Count braces outside of pipe blocks
      for (const char of line) {
        if (char === '{') {
          braceCount++;
        } else if (char === '}') {
          braceCount--;
        }
      }
    }
    
    const isComplete = braceCount === 0 && !inPipeBlock;
    console.log('🔍 D2 completeness check:', {
      braceCount,
      inPipeBlock,
      pipeBlockDelimiter,
      isComplete,
      totalLines: lines.length
    });
    
    return isComplete;
  };

  // Monitor messages for streaming D2 code extraction
  useEffect(() => {
    console.log('📊 Streaming monitor useEffect triggered, messages.length:', messages.length);
    if (messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    console.log('📊 Last message role:', lastMessage.role);
    if (lastMessage.role !== 'assistant') return;
    
    // Get the current streaming text from the last assistant message
    const textParts = lastMessage.parts.filter((part: Record<string, unknown>) => part.type === 'text');
    const currentText = textParts.map((part: Record<string, unknown>) => part.text as string).join('');
    console.log('📊 Current text preview:', currentText.substring(0, 200) + '...');
    
    // Check if this is different from our last processed text
    if (currentText !== streamingMessageText) {
      console.log('🔄 New streaming text detected, length:', currentText.length);
      setStreamingMessageText(currentText);
      
      // Reset streaming state when new message starts (text length decreases)
      if (currentText.length < streamingMessageText.length) {
        console.log('🔄 New message detected, resetting streaming state');
      }
      
      // Check if there's D2 code in the current streaming text
      if (currentText) {
        console.log('🔄 Current text length:', currentText.length);
        console.log('🔄 RAJA Current text preview:', currentText);
        
        // Extract D2 code by finding ```d2 block (complete or incomplete)
        const d2Match = currentText.match(/```d2\n([\s\S]*?)(?:\n```|$)/);
        
        let extractedD2Code = '';
        if (d2Match) {
          extractedD2Code = d2Match[1];
          console.log('🔄 D2 code extracted, length:', extractedD2Code.length);
        }
        
        if (extractedD2Code.trim()) {
          console.log('🔄 Streaming D2 detected, setting isStreamingD2 to true');
          
          setStreamingD2Code(extractedD2Code);
          setIsStreamingD2(true);
          
          //if ( extractedD2Code.endsWith('\n')) {
          // Check if D2 code is complete (all blocks properly closed)
            const isComplete = isD2CodeComplete(extractedD2Code);
            if (isComplete) {
              console.log('🔄 Complete D2 code passed to renderD2WithTerrastruct:', extractedD2Code);
              renderD2WithTerrastruct(extractedD2Code);
            } else {
              console.log('🔄 D2 code incomplete - waiting for complete blocks. Complete:', isComplete, 'Ends with newline:', extractedD2Code.endsWith('\n'));
            }
          //}
          
          // Auto-switch to canvas view when D2 streaming starts to show live rendering
          if (viewMode !== "canvas") {
            console.log('🔄 Switching to canvas view');
            setViewMode("canvas");
          }
          
          // Auto-scroll to bottom of code view when D2 code is streaming
          setTimeout(() => {
            if (codeViewRef.current) {
              codeViewRef.current.scrollTop = codeViewRef.current.scrollHeight;
            }
          }, 50);
          
          //console.log('Streaming D2 code:', extractedD2Code);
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

  // Function to generate a UUID
  const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  // Function to create diagram using MCP tool
  const createDiagramWithMCP = useCallback(async (d2Code: string) => {
    
    if (!mcpClientRef.current || mcpToolsRef.current.length === 0) {
      console.log('MCP client not available or no tools, skipping diagram creation');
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

      // Generate new UUID for the diagram
      const diagramId = generateUUID();
      console.log('Creating new diagram with ID:', diagramId);

      // Call the d2_create MCP tool
      const createResult = await mcpClientRef.current.callTool({
        name: 'd2_create',
        arguments: {
          id: diagramId,
          content: d2Code
        }
      });

      console.log('✅ New diagram created successfully!');
      console.log('Result:', createResult);

      // Store new diagram_id in state (this discards the old one)
      setCurrentDiagramId(diagramId);
      diagramIdRef.current = diagramId;

      console.log('New diagram ID stored:', diagramId);
      if (oldDiagramId) {
        console.log(`✅ Old diagram (${oldDiagramId}) discarded, using new diagram (${diagramId}) going forward`);
      }
    } catch (error) {
      console.error('❌ Error creating diagram with MCP:', error);
    }
  }, [currentDiagramId]);

  // Handle MCP connection after diagram compilation
  useEffect(() => {
    // If we have compiled D2 code but no diagram ID yet, and MCP tools are now available,
    // create the diagram with MCP
    if (currentD2Code && !currentDiagramId && mcpClientRef.current && mcpToolsRef.current.length > 0) {
      console.log('MCP tools available, creating diagram for compiled D2 code...');
      createDiagramWithMCP(currentD2Code);
    }
  }, [mcpClient, mcpTools, currentD2Code, currentDiagramId, createDiagramWithMCP]);

  // Add local state for input handling since the new API doesn't provide these
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";

  // Monitor when streaming should end (when LLM response is complete)
  useEffect(() => {
    console.log('🔄 Streaming reset effect triggered:', { isLoading, isStreamingD2, hasStreamingHtml: !!streamingD2Html });
    // If we're not loading and we were streaming, reset the streaming state
    // BUT keep streaming active if we have rendered SVG content to display
    if (!isLoading && isStreamingD2 && !streamingD2Html) {
      console.log('🔄 Resetting streaming state - no SVG content to preserve');
      setIsStreamingD2(false);
    }
  }, [isLoading, isStreamingD2, streamingD2Html]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: input }]
    });
    setInput("");
  };

  const append = useCallback(async (message: { role: "user"; content: string }) => {
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: message.content }]
    });
  }, [sendMessage]);

  const compileD2Code = useCallback(async (d2Code: string, isFromLLM: boolean = false) => {
    if (!d2Code.trim()) return;
    
    setIsCompiling(true);
    setCompilationError("");
    
    try {
      const response = await fetch("/api/compile-d2", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ d2Code }),
      });

      const result = await response.json();

      if (response.ok) {
        setCompiledSvg(result.svg);
        setViewMode("canvas");
        // Reset zoom removed for debugging
        // Reset retry count on successful compilation
        setRetryCount(0);
        
        // Note: Diagram creation with MCP will be handled by useEffect when MCP tools become available
        console.log('D2 compilation successful, diagram creation will be handled by MCP when tools are available');
        
      } else {
        setCompilationError(result.error);
        
        // Only retry if this is LLM-generated code and we haven't exceeded max retries
        if (isFromLLM && retryCount < MAX_LLM_D2_CODE_RETRY) {
          console.log(`D2 compilation failed (attempt ${retryCount + 1}/${MAX_LLM_D2_CODE_RETRY}). Requesting LLM to fix the error.`);
          
          // Increment retry count
          setRetryCount(prev => prev + 1);
          
          // Send error back to LLM for correction
          const errorMessage = `The D2 code you just generated has a compilation error. Please fix it and provide the corrected D2 code.

Error: ${result.error}

Please analyze the error and provide a corrected version of the D2 code.`;

          // Use append to add a user message asking for correction
          await append({
            role: "user",
            content: errorMessage
          });
        } else if (isFromLLM && retryCount >= MAX_LLM_D2_CODE_RETRY) {
          // Max retries reached, show error and ask user to manually edit
          setCompilationError(`Maximum retry attempts (${MAX_LLM_D2_CODE_RETRY}) reached. The LLM was unable to generate valid D2 code. Please manually edit the code in the Code view to fix the compilation error.

Original error: ${result.error}`);
          console.error(`Max retries (${MAX_LLM_D2_CODE_RETRY}) reached for D2 compilation. Error:`, result.error);
        } else {
          // This is user-edited code or not from LLM, just show the error
          console.error("D2 compilation error (user-edited code):", result.error);
        }
      }
    } catch (error) {
      setCompilationError("Failed to compile D2 code");
      console.error("Compilation error:", error);
    } finally {
      setIsCompiling(false);
    }
  }, [retryCount, append]);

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
      if (mcpClientRef.current && mcpToolsRef.current.length > 0) {
        console.log('User edited and saved D2 code, creating new diagram with MCP...');
        await createDiagramWithMCP(editableD2Code);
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

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev * 1.25, 20));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev / 1.25, 0.01));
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
    if (!input.trim()) return;
    handleSubmit(e);
  };







  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Panel - Chat Interface */}
      <div className="w-1/3 bg-white border-r border-gray-200 flex flex-col">
        {/* Chat Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link 
              href="/"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">AI Diagram Chat</h1>
              <p className="text-sm text-gray-500">Describe your system and get diagrams</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={() => window.location.reload()}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Start new conversation"
            >
              <RotateCcw className="w-5 h-5 text-gray-600" />
            </button>
          </div>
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
                    <li>&quot;Create a microservices architecture&quot;</li>
                    <li>&quot;Show a database schema for an e-commerce app&quot;</li>
                    <li>&quot;Design a CI/CD pipeline diagram&quot;</li>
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
                <div className="text-sm">
                  <Streamdown parseIncompleteMarkdown={true}>
                    {getTextWithoutD2Code(
                      message.parts
                        .filter(part => part.type === 'text')
                        .map(part => part.text as string)
                        .join('')
                    )}
                  </Streamdown>
                </div>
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



          
          <form onSubmit={handleFormSubmit} className="flex space-x-2">
            <button
              type="button"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Attach files (coming soon)"
            >
              <Paperclip className="w-5 h-5 text-gray-400" />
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
              disabled={isLoading || !input.trim()}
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
          <h2 className="text-lg font-semibold text-gray-900">
            {viewMode === "canvas" ? "Diagram Canvas" : "D2 Code"}
          </h2>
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
            
            {/* Zoom Controls removed for debugging */}
            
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
              {/* {isCompiling ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Compiling diagram...</p>
                  </div>
                </div>
              ) : */ compilationError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center max-w-md">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h3 className="text-red-800 font-medium mb-2">Compilation Error</h3>
                      <p className="text-red-600 text-sm">{compilationError}</p>
                    </div>
                  </div>
                </div>
              ) : isStreamingD2 ? (
                <div className="bg-white overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
                  <div className="w-full h-full p-4">
                    {/* Debug info */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded p-2 mb-2 text-xs">
                      <div>isStreamingD2: {String(isStreamingD2)}</div>
                      <div>streamingD2Code length: {streamingD2Code.length}</div>
                      <div>streamingD2Html length: {streamingD2Html.length}</div>
                      <div>isRenderingStreamingD2: {String(isRenderingStreamingD2)}</div>
                      <div>viewMode: {viewMode}</div>
                    </div>
                    
                    {(isRenderingStreamingD2 && !streamingD2Html) && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-blue-700 text-sm">
                          Processing streaming D2 code...
                        </span>
                      </div>
                    )}
                    {streamingD2Html && (
                      <div 
                        className="streaming-d2-content"
                        style={{
                          display: 'block',
                          width: '100%',
                          height: 'auto',
                          overflow: 'visible'
                        }}
                        dangerouslySetInnerHTML={{ __html: streamingD2Html }}
                      />
                    )}
                  </div>
                </div>
              ) : compiledSvg ? (
                <div className="bg-white overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
                  <div 
                    ref={diagramContainerRef}
                    className="diagram-zoom-container w-full h-full"
                    style={{
                      overflow: 'auto',
                      position: 'relative',
                      padding: '10px',
                    }}
                  >
                    <div 
                      className="diagram-content"
                      style={{
                        display: 'inline-block',
                        minWidth: 'max-content',
                        minHeight: 'max-content'
                      }}
                      dangerouslySetInnerHTML={{ __html: compiledSvg }}
                    />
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
  );
}
