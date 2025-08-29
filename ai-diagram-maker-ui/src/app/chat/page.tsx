"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Code, Eye, ArrowLeft, Paperclip, RotateCcw, Copy, Download, ZoomIn, ZoomOut, Maximize } from "lucide-react";
import Link from "next/link";
import { useChat } from "ai/react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  d2Code?: string;
}

export default function ChatPage() {
  const [viewMode, setViewMode] = useState<"canvas" | "code">("canvas");
  const [currentD2Code, setCurrentD2Code] = useState<string>("");
  const [compiledSvg, setCompiledSvg] = useState<string>("");
  const [isCompiling, setIsCompiling] = useState(false);
  const [compilationError, setCompilationError] = useState<string>("");
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isAutoFit, setIsAutoFit] = useState<boolean>(true);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
    onFinish: (message) => {
      // Extract D2 code from the response and compile it
      const d2CodeMatch = message.content.match(/```d2\n([\s\S]*?)\n```/);
      if (d2CodeMatch) {
        const d2Code = d2CodeMatch[1];
        setCurrentD2Code(d2Code);
        compileD2Code(d2Code);
      }
    },
  });

  const compileD2Code = async (d2Code: string) => {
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
        // Reset zoom when new diagram loads
        setIsAutoFit(true);
        // Don't set zoom level here - let the useEffect handle it
      } else {
        setCompilationError(result.error);
        // Send error back to LLM for correction
        if (result.error) {
          // You can implement error feedback to LLM here
          console.error("Compilation error:", result.error);
        }
      }
    } catch (error) {
      setCompilationError("Failed to compile D2 code");
      console.error("Compilation error:", error);
    } finally {
      setIsCompiling(false);
    }
  };

  const copyD2Code = async () => {
    if (!currentD2Code) return;
    
    try {
      await navigator.clipboard.writeText(currentD2Code);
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
    setIsAutoFit(false);
    setZoomLevel(prev => Math.min(prev * 1.25, 20));
  };

  const handleZoomOut = () => {
    setIsAutoFit(false);
    setZoomLevel(prev => Math.max(prev / 1.25, 0.01));
  };

  const handleAutoFit = () => {
    setIsAutoFit(true);
    // Force a recalculation by temporarily setting zoom to 1
    setZoomLevel(1);
    // The useEffect will calculate and set the proper zoom level
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

    // Auto-fit diagram when SVG content changes
  useEffect(() => {
    if (compiledSvg && isAutoFit && diagramContainerRef.current) {
      // Use a timeout to ensure the DOM is fully rendered
      const timeoutId = setTimeout(() => {
        const container = diagramContainerRef.current;
        if (!container) return;
        
        const svgElement = container.querySelector('svg');
        if (!svgElement) return;

        // Get the SVG's natural dimensions - try multiple methods
        let svgWidth, svgHeight;
        
        // Method 1: Try viewBox first
        const viewBox = svgElement.getAttribute('viewBox');
        if (viewBox) {
          const parts = viewBox.split(' ').map(Number);
          if (parts.length === 4) {
            svgWidth = parts[2];
            svgHeight = parts[3];
          }
        }
        
        // Method 2: If no viewBox, try getBBox
        if (!svgWidth || !svgHeight) {
          try {
            const bbox = svgElement.getBBox();
            svgWidth = bbox.width;
            svgHeight = bbox.height;
          } catch (e) {
            console.warn('getBBox failed:', e);
          }
        }
        
        // Method 3: Fallback to client dimensions
        if (!svgWidth || !svgHeight) {
          svgWidth = svgElement.clientWidth || 100;
          svgHeight = svgElement.clientHeight || 100;
        }
        
        // Method 4: Last resort - parse SVG content
        if (!svgWidth || !svgHeight) {
          const widthAttr = svgElement.getAttribute('width');
          const heightAttr = svgElement.getAttribute('height');
          if (widthAttr && heightAttr) {
            svgWidth = parseInt(widthAttr);
            svgHeight = parseInt(heightAttr);
          }
        }

        // Get container dimensions
        const containerRect = container.getBoundingClientRect();
        
        // Calculate scale to fit with minimal padding
        const padding = 20; // 10px padding on each side
        const availableWidth = containerRect.width - padding;
        const availableHeight = containerRect.height - padding;
        
        // Force minimum dimensions if SVG is too small
        const minSvgSize = 100;
        if (svgWidth < minSvgSize) svgWidth = minSvgSize;
        if (svgHeight < minSvgSize) svgHeight = minSvgSize;
        
        const scaleX = availableWidth / svgWidth;
        const scaleY = availableHeight / svgHeight;
        
        // Use the larger scale to fill more space, with minimum of 3x
        const autoScale = Math.max(Math.max(scaleX, scaleY), 3);
        
        if (autoScale > 0 && isFinite(autoScale)) {
          setZoomLevel(autoScale);
          console.log('Auto-fit calculated:', { 
            svgWidth, 
            svgHeight, 
            availableWidth, 
            availableHeight, 
            scaleX, 
            scaleY, 
            autoScale,
            containerRect: { width: containerRect.width, height: containerRect.height }
          });
        } else {
          console.warn('Invalid auto-fit scale calculated:', { svgWidth, svgHeight, availableWidth, availableHeight, autoScale });
          setZoomLevel(3); // Force minimum 3x zoom
        }
      }, 500);

      return () => clearTimeout(timeoutId);
    }
  }, [compiledSvg, isAutoFit]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    handleSubmit(e);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Panel - Chat Interface */}
      <div className="w-1/2 bg-white border-r border-gray-200 flex flex-col">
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
          <button
            onClick={() => window.location.reload()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Start new conversation"
          >
            <RotateCcw className="w-5 h-5 text-gray-600" />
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
                  {message.content}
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
            <input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="Describe your diagram..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
      <div className="w-1/2 flex flex-col">
        {/* Canvas Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {viewMode === "canvas" ? "Diagram Canvas" : "D2 Code"}
          </h2>
          <div className="flex items-center space-x-2">
            {/* Action Buttons */}
            {currentD2Code && (
              <>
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
                  onClick={handleAutoFit}
                  className={`p-2 hover:bg-gray-100 rounded-lg transition-colors ${
                    isAutoFit ? 'bg-blue-100 text-blue-600' : 'text-gray-600'
                  }`}
                  title="Auto Fit"
                >
                  <Maximize className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    console.log('Current state:', { 
                      zoomLevel, 
                      isAutoFit, 
                      compiledSvg: !!compiledSvg,
                      container: diagramContainerRef.current?.getBoundingClientRect()
                    });
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
                  title="Debug Info"
                >
                  <Code className="w-4 h-4" />
                </button>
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
                <div className="bg-white rounded-lg shadow-sm overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
                  <div 
                    ref={diagramContainerRef}
                    className="diagram-zoom-container w-full h-full"
                    style={{
                      overflow: zoomLevel > 1.2 ? 'auto' : 'hidden',
                      position: 'relative',
                      padding: '10px'
                    }}
                  >
                    <div 
                      className="diagram-content"
                      style={{
                        transform: `scale(${zoomLevel})`,
                        transformOrigin: isAutoFit && zoomLevel <= 1.2 ? 'center center' : 'top left',
                        transition: isAutoFit ? 'none' : 'transform 0.2s ease-in-out',
                        display: 'inline-block',
                        minWidth: 'max-content',
                        minHeight: 'max-content',
                        margin: isAutoFit && zoomLevel <= 1.2 ? 'auto' : '0'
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
                <div className="bg-gray-900 rounded-lg h-full overflow-auto relative">
                  <div className="absolute top-3 right-3 z-10">
                    <button
                      onClick={copyD2Code}
                      className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                      title="Copy D2 Code"
                    >
                      <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-400' : 'text-gray-400'}`} />
                    </button>
                  </div>
                  <pre className="text-green-400 text-sm font-mono whitespace-pre-wrap p-4 pr-12">
                    {currentD2Code}
                  </pre>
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
