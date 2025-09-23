'use client'

import Image from 'next/image'
import { SidebarHeader } from '@/components/ui/sidebar'

interface DashboardSidebarHeaderProps {
  title?: string
}

export function DashboardSidebarHeader({ 
  title = "AI Diagram Maker" 
}: DashboardSidebarHeaderProps) {
  return (
    <SidebarHeader className="border-b p-4">
      <div className="flex items-center gap-3">
        <Image
          src="/sidebar-logo-1.png"
          alt="AI Diagram Maker"
          width={1600}
          height={200}
          className="h-12 md:h-14 lg:h-16 w-auto"
        />
      </div>
    </SidebarHeader>
  )
}
