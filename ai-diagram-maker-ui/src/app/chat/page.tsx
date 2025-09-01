"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Code, Eye, ArrowLeft, Paperclip, RotateCcw, Copy, Download, ZoomIn, ZoomOut, Save, Server } from "lucide-react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Maximum number of times to retry D2 code generation when LLM-generated code fails compilation
const MAX_LLM_D2_CODE_RETRY = parseInt(process.env.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY || "3");

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  d2Code?: string;
}

interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
}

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
  const [isLLMGenerated, setIsLLMGenerated] = useState<boolean>(false);
  const [lastLLMGeneratedCode, setLastLLMGeneratedCode] = useState<string>("");
  
  // MCP integration state
  const [mcpTools, setMcpTools] = useState<MCPTool[]>([]);
  const [mcpConnectionStatus, setMcpConnectionStatus] = useState<"disconnected" | "connecting" | "connected" | "error">("disconnected");
  const [mcpClient, setMcpClient] = useState<Client | null>(null);
  
  // Diagram management state
  const [currentDiagramId, setCurrentDiagramId] = useState<string>("");
  
  // Refs to store current values for the transport body function
  const mcpToolsRef = useRef<MCPTool[]>([]);
  const diagramIdRef = useRef<string>("");
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);

  // Function to connect to MCP server and list available tools
  const connectToMCPServer = async () => {
    let client: Client | null = null;
    let transport: StreamableHTTPClientTransport | null = null;

    try {
      setMcpConnectionStatus("connecting");
      console.log('Connecting to MCP server at http://localhost:8080/mcp...');
      
      // Create the transport
      transport = new StreamableHTTPClientTransport(
        new URL('http://localhost:8080/mcp')
      );

      // Create the client
      client = new Client({
        name: "AI-Diagram-Maker-Client",
        version: "1.0.0"
      });

      // Connect to the transport
      await client.connect(transport);
      console.log('✅ Successfully connected to MCP server!');
      
      // List tools
      const result = await client.listTools({});
      const tools = result.tools;

      console.log('\n📋 Available MCP tools:', tools.length);
      
      if (tools && tools.length > 0) {
        const toolList: MCPTool[] = tools.map(tool => ({
          name: tool.name,
          description: tool.description || 'No description available',
          inputSchema: tool.inputSchema || {}
        }));
        
        setMcpTools(toolList);
        setMcpClient(client);
        setMcpConnectionStatus("connected");
        
        // Store tools in localStorage for persistence across sessions
        localStorage.setItem('mcpTools', JSON.stringify(toolList));
        
      } else {
        console.log('No tools found on the MCP server.');
        setMcpConnectionStatus("connected");
      }

    } catch (error) {
      console.error('❌ Error connecting to MCP server:', error);
      setMcpConnectionStatus("error");
      
      // Try to load cached tools from localStorage
      const cachedTools = localStorage.getItem('mcpTools');
      if (cachedTools) {
        try {
          const tools = JSON.parse(cachedTools);
          setMcpTools(tools);
          console.log('Loaded cached MCP tools from localStorage');
        } catch (parseError) {
          console.error('Failed to parse cached MCP tools:', parseError);
        }
      }
    } finally {
      // Don't close the client here - we want to keep the connection open
      // Only close transport if connection failed
      if (mcpConnectionStatus === "error" && transport) {
        try {
          await transport.close();
        } catch (closeError) {
          console.error('Error closing transport:', closeError);
        }
      }
    }
  };



  // Load cached MCP tools and diagram ID on component mount
  useEffect(() => {
    const cachedTools = localStorage.getItem('mcpTools');
    if (cachedTools) {
      try {
        const tools = JSON.parse(cachedTools);
        setMcpTools(tools);
        console.log('Loaded cached MCP tools from localStorage');
      } catch (parseError) {
        console.error('Failed to parse cached MCP tools:', parseError);
      }
    }

    // Load current diagram ID
    const storedDiagramId = localStorage.getItem('currentDiagramId');
    if (storedDiagramId) {
      setCurrentDiagramId(storedDiagramId);
      console.log('Loaded current diagram ID:', storedDiagramId);
    }
  }, []);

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

  const { messages, sendMessage, status, error } = useChat({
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
    onData: (data) => {
      console.log("Data:", data);
    },
    onToolCall: (data) => {
      console.log("Tool call:", data);
    },
    onFinish: ({ message }) => {
      console.log("Message:", message);
      // Extract D2 code from the response and compile it
      // Find text parts in the message
      const textParts = message.parts.filter((part: any) => part.type === 'text');
      const fullText = textParts.map((part: any) => part.text).join('');
      const d2CodeMatch = fullText.match(/```d2\n([\s\S]*?)\n```/);
      if (d2CodeMatch) {
        const d2Code = d2CodeMatch[1];
        setCurrentD2Code(d2Code);
        setEditableD2Code(d2Code);
        setHasUnsavedChanges(false);
        setIsLLMGenerated(true);
        setLastLLMGeneratedCode(d2Code);
        setRetryCount(0); // Reset retry count for new LLM-generated code
        compileD2Code(d2Code, true); // Pass true to indicate this is LLM-generated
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

  // Add local state for input handling since the new API doesn't provide these
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";
  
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

  const append = async (message: { role: "user"; content: string }) => {
    sendMessage({ 
      role: "user", 
      parts: [{ type: "text", text: message.content }]
    });
  };

  const compileD2Code = async (d2Code: string, isFromLLM: boolean = false) => {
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
        // Reset zoom to a good visible size (250%) when new diagram loads
        setZoomLevel(5);
        // Reset retry count on successful compilation
        setRetryCount(0);
        
        // After successful D2 compilation, connect to MCP server if not already connected
        if (mcpConnectionStatus === "disconnected" && mcpTools.length === 0) {
          console.log('D2 compilation successful, now connecting to MCP server...');
          connectToMCPServer();
        }
        
        // After successful compilation, create diagram using MCP tool
        if (mcpConnectionStatus === "connected" && mcpTools.length > 0) {
          console.log('D2 compilation successful, creating diagram with MCP...');
          await createDiagramWithMCP(d2Code);
        }
        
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
  };

  const handleCodeChange = (newCode: string) => {
    setEditableD2Code(newCode);
    setHasUnsavedChanges(newCode !== currentD2Code);
    // Mark as user-edited (not LLM-generated) when user makes changes
    if (newCode !== lastLLMGeneratedCode) {
      setIsLLMGenerated(false);
    }
  };

  const saveD2Code = async () => {
    if (!hasUnsavedChanges) return;
    
    setIsSaving(true);
    try {
      // Update the current code
      setCurrentD2Code(editableD2Code);
      setHasUnsavedChanges(false);
      
      // Automatically compile the new code (pass false since this is user-saved code)
      await compileD2Code(editableD2Code, false);
    } catch (error) {
      console.error("Failed to save D2 code:", error);
    } finally {
      setIsSaving(false);
    }
  };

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

  // Function to generate a UUID
  const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  // Function to create diagram using MCP tool
  const createDiagramWithMCP = async (d2Code: string) => {
    
    if (!mcpClient || mcpTools.length === 0) {
      console.log('MCP client not available or no tools, skipping diagram creation');
      return;
    }

    try {
      // Check if we have a d2_create tool
      const d2CreateTool = mcpTools.find(tool => tool.name === 'd2_create');
      if (!d2CreateTool) {
        console.log('d2_create tool not available');
        return;
      }

      // Generate new UUID for the diagram
      const diagramId = generateUUID();
      console.log('Creating diagram with ID:', diagramId);

      // Call the d2_create MCP tool
      const createResult = await mcpClient.callTool({
        name: 'd2_create',
        arguments: {
          id: diagramId,
          content: d2Code
        }
      });

      console.log('✅ Diagram created successfully!');
      console.log('Result:', createResult);

      // Store diagram_id in localStorage and state
      localStorage.setItem('currentDiagramId', diagramId);
      setCurrentDiagramId(diagramId);
      diagramIdRef.current = diagramId;

      console.log('Diagram ID stored:', diagramId);
    } catch (error) {
      console.error('❌ Error creating diagram with MCP:', error);
    }
  };



  // Function to clear current diagram and start fresh
  const clearCurrentDiagram = () => {
    localStorage.removeItem('currentDiagramId');
    setCurrentDiagramId("");
    diagramIdRef.current = "";
    setCurrentD2Code("");
    setEditableD2Code("");
    setCompiledSvg("");
    setCompilationError("");
    setHasUnsavedChanges(false);
    console.log('Current diagram cleared, ready for new diagram');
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
            {/* MCP Connection Status */}
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                mcpConnectionStatus === "connected" ? "bg-green-500" :
                mcpConnectionStatus === "connecting" ? "bg-yellow-500" :
                mcpConnectionStatus === "error" ? "bg-red-500" : "bg-gray-400"
              }`} />
              <span className="text-xs text-gray-600">
                MCP: {mcpConnectionStatus === "connected" ? `${mcpTools.length} tools` : mcpConnectionStatus}
              </span>
            </div>
            
            {/* Manual MCP Connect Button */}
            {mcpConnectionStatus === "disconnected" && (
              <button
                onClick={connectToMCPServer}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-xs text-gray-600"
                title="Connect to MCP server"
              >
                <Server className="w-4 h-4" />
              </button>
            )}
            
            <div className="w-px h-6 bg-gray-300" />
            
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
                  Describe your software architecture, and I'll create a professional diagram for you.
                </p>
                <div className="text-left text-xs text-blue-600 space-y-1">
                  <p>Try examples like:</p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>"Create a microservices architecture"</li>
                    <li>"Show a database schema for an e-commerce app"</li>
                    <li>"Design a CI/CD pipeline diagram"</li>
                  </ul>
                </div>
              </div>
              
              {/* MCP Tools Display */}
              {mcpTools.length > 0 && (
                <div className="mt-6 bg-green-50 rounded-lg p-4 max-w-md mx-auto">
                  <h4 className="text-sm font-medium text-green-900 mb-2 flex items-center">
                    <Server className="w-4 h-4 mr-2" />
                    Available MCP Tools
                  </h4>
                  <div className="text-left text-xs text-green-700 space-y-1">
                    <p className="mb-2">The following tools are now available for enhanced diagram creation:</p>
                    <ul className="space-y-1">
                      {mcpTools.slice(0, 3).map((tool, index) => (
                        <li key={index} className="flex items-start">
                          <span className="text-green-600 mr-2">•</span>
                          <div>
                            <span className="font-medium">{tool.name}</span>
                            <p className="text-green-600">{tool.description}</p>
                          </div>
                        </li>
                      ))}
                      {mcpTools.length > 3 && (
                        <li className="text-green-600 text-center pt-1">
                          +{mcpTools.length - 3} more tools available
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              )}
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
                <div className="whitespace-pre-wrap text-sm">
                  {message.parts
                    .filter(part => part.type === 'text')
                    .map(part => part.text)
                    .join('')}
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
          {/* MCP Tools Status */}
          {mcpTools.length > 0 && (
            <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center justify-between text-xs text-green-700">
                <span className="flex items-center">
                  <Server className="w-3 h-3 mr-1" />
                  {mcpTools.length} MCP tool{mcpTools.length !== 1 ? 's' : ''} available
                </span>
                <span className="text-green-600">
                  Enhanced diagram creation enabled
                </span>
              </div>
              <div className="mt-2 text-xs text-green-600">
                <p>These tools enhance the AI's ability to create detailed and accurate diagrams.</p>
              </div>
            </div>
          )}

          {/* Current Diagram Status */}
          {currentDiagramId && (
            <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-between text-xs text-blue-700">
                <span className="flex items-center">
                  <Eye className="w-3 h-3 mr-1" />
                  Working with existing diagram
                </span>
                <button
                  onClick={clearCurrentDiagram}
                  className="text-blue-600 hover:text-blue-800 underline"
                  title="Clear current diagram and start fresh"
                >
                  Start new diagram
                </button>
              </div>
              <div className="mt-2 text-xs text-blue-600">
                <p>Ask for changes to modify the current diagram, or "create a new diagram" for a fresh start.</p>
              </div>
            </div>
          )}
          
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
            
            {/* Zoom Controls for Canvas */}
            {viewMode === "canvas" && compiledSvg && (
              <>
                <div className="w-px h-6 bg-gray-300" />
                <button
                  onClick={handleZoomIn}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={handleZoomOut}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4 text-gray-600" />
                </button>
                <span className="text-xs text-gray-500 min-w-[3rem] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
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
            </button>
          </div>
        </div>

        {/* Canvas/Code Content */}
        <div className="flex-1 bg-gray-50" style={{ height: 'calc(100vh - 73px)' }}>
          {viewMode === "canvas" ? (
            <div className="w-full h-full p-4">
              {isCompiling ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Compiling diagram...</p>
                  </div>
                </div>
              ) : compilationError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center max-w-md">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h3 className="text-red-800 font-medium mb-2">Compilation Error</h3>
                      <p className="text-red-600 text-sm">{compilationError}</p>
                    </div>
                  </div>
                </div>
              ) : compiledSvg ? (
                <div className="bg-white overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
                  <div 
                    ref={diagramContainerRef}
                    className="diagram-zoom-container w-full h-full"
                    style={{
                      overflow: zoomLevel > 1 ? 'auto' : 'hidden',
                      position: 'relative',
                      padding: '10px',
                    }}
                  >
                    <div 
                      className="diagram-content"
                      style={{
                        transform: `scale(${zoomLevel})`,
                        transformOrigin: 'top left',
                        transition: 'transform 0.2s ease-in-out',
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
              {currentD2Code ? (
                <div className="bg-gray-900 rounded-lg h-full overflow-hidden relative flex flex-col">
                  {/* Header with unsaved changes indicator */}
                  {hasUnsavedChanges && (
                    <div className="bg-yellow-600 text-yellow-100 px-3 py-1 text-xs font-medium">
                      Unsaved changes - Click Save to compile
                    </div>
                  )}
                  
                  {/* Code Editor */}
                  <div className="flex-1 relative">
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
