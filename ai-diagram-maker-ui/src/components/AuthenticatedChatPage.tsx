'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import { Send, Code, Eye, ArrowLeft, Paperclip, RotateCcw, Copy, Download, Save, ZoomIn, ZoomOut, Maximize, RotateCw, X, FileImage, FileText, Settings, CheckCircle, AlertCircle, Clock, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { Streamdown } from 'streamdown'
import { 
  loadCachedMCPTools, 
  saveMCPToolsToCache,
  MCPTool
} from '@/lib/mcp-utils'
import { isD2CodeComplete } from '@/lib/d2-parser'
import { compileD2ClientSide, D2CompilationResult } from '@/lib/d2-client-compiler'
import { getToolDisplayName } from '@/lib/d2-mcp-tools-utils'
import UserProfile from './UserProfile'

// Maximum number of times to retry D2 code generation when LLM-generated code fails compilation
const MAX_LLM_D2_CODE_RETRY = parseInt(process.env.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY || "3");

// Enum for D2 code source types
enum D2CodeSource {
  TOOL_RESULT = "tool_result",
  STREAMED_D2_CODE = "streamed_d2_code",
  TEXT_MARKDOWN_BLOCK = "text_markdown_block"
}

export default function AuthenticatedChatPage() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
      
      if (!user) {
        router.push('/login')
      }
    }

    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          router.push('/login')
        } else if (event === 'SIGNED_IN' && session) {
          setUser(session.user)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router, supabase.auth])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect to login
  }

  return <ChatPageWithAuth user={user} />
}

function ChatPageWithAuth({ user }: { user: User }) {
  const [viewMode, setViewMode] = useState<"canvas" | "code">("canvas")
  const [currentD2Code, setCurrentD2Code] = useState<string>("")
  const [editableD2Code, setEditableD2Code] = useState<string>("")
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false)
  const [compiledSvg, setCompiledSvg] = useState<string>("")
  const [isSaving, setIsSaving] = useState(false)
  const [compilationError, setCompilationError] = useState<string>("")
  const [isAutoFixingError, setIsAutoFixingError] = useState<boolean>(false)
  const [copySuccess, setCopySuccess] = useState<boolean>(false)
  
  // Zoom control state
  const [zoomScale, setZoomScale] = useState<number>(1)
  const [zoomTranslateX, setZoomTranslateX] = useState<number>(0)
  const [zoomTranslateY, setZoomTranslateY] = useState<number>(0)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [lastMouseX, setLastMouseX] = useState<number>(0)
  const [lastMouseY, setLastMouseY] = useState<number>(0)
  
  // Retry mechanism state
  const [retryCount, setRetryCount] = useState<number>(0)
  
  // Streaming D2 code state
  const [streamingD2Code, setStreamingD2Code] = useState<string>("")
  const [isStreamingD2, setIsStreamingD2] = useState<boolean>(false)
  const [streamingMessageText, setStreamingMessageText] = useState<string>("")
  const [streamingD2Html, setStreamingD2Html] = useState<string>("")
  const [isRenderingStreamingD2, setIsRenderingStreamingD2] = useState<boolean>(false)

  // MCP tools state
  const [mcpTools, setMcpTools] = useState<MCPTool[]>([])
  
  // Diagram management state
  const [currentDiagramId, setCurrentDiagramId] = useState<string>("")
  
  // Refs to store current values for the transport body function
  const mcpToolsRef = useRef<MCPTool[]>([])
  const diagramIdRef = useRef<string>("")
  const retryCountRef = useRef<number>(0)
  
  const chatEndRef = useRef<HTMLDivElement>(null)
  const diagramContainerRef = useRef<HTMLDivElement>(null)
  const svgWrapperRef = useRef<HTMLDivElement>(null)
  const codeViewRef = useRef<HTMLDivElement>(null)

  // Add local state for input handling
  const [input, setInput] = useState("")
  const [files, setFiles] = useState<FileList | undefined>(undefined)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Simple chat implementation for now
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: () => ({
        mcpTools: mcpToolsRef.current,
        diagramId: diagramIdRef.current,
      }),
    }),
  })

  const isLoading = status === "submitted" || status === "streaming"

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() && !files?.length) return
    
    sendMessage({ 
      text: input,
      files: files
    })
    
    setInput("")
    setFiles(undefined)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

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
            <UserProfile user={user} />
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
                <div className="text-sm">
                  <Streamdown parseIncompleteMarkdown={true}>
                    {message.parts
                      .filter(part => part.type === 'text')
                      .map(part => typeof part.text === 'string' ? part.text : JSON.stringify(part.text))
                      .join('')}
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
          <form onSubmit={handleSubmit} className="flex space-x-2">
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
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {viewMode === "canvas" ? "Diagram Canvas" : "D2 Code"}
            </h2>
          </div>
          <div className="flex items-center space-x-2">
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
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500">Your diagram will appear here</p>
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
      </div>
    </div>
  )
}
