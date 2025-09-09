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

  return <ChatPageContent user={user} />
}
