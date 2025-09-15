'use client'

import { Brain } from 'lucide-react'
import { SidebarHeader } from '@/components/ui/sidebar'

interface DashboardSidebarHeaderProps {
  title?: string
}

export function DashboardSidebarHeader({ 
  title = "AI Diagram Maker" 
}: DashboardSidebarHeaderProps) {
  return (
    <SidebarHeader className="border-b p-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <span className="font-semibold">{title}</span>
      </div>
    </SidebarHeader>
  )
}
