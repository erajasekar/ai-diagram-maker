'use client'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { SearchBar } from './SearchBar'
import { Button } from '@/components/ui/button'
import { HelpCircle, Plus } from 'lucide-react'
import Link from 'next/link'

interface DashboardHeaderProps {
  searchTerm: string
  onSearch: (term: string) => void
}

export function DashboardHeader({ searchTerm, onSearch }: DashboardHeaderProps) {
  return (
    <div className="border-b">
      {/* Mobile/Tablet Create Diagram Button - Only visible on mobile/tablet */}
      <div className="lg:hidden px-4 pt-4 pb-2 flex justify-end">
        <Button asChild className="bg-gradient-to-r from-[#1798A3] to-[#355CA8] hover:from-[#1798A3]/90 hover:to-[#355CA8]/90 text-white shadow-sm">
          <Link href="/diagram/new">
            <Plus className="w-4 h-4 mr-2" />
            <span className="font-medium">Create Diagram</span>
          </Link>
        </Button>
      </div>

      {/* Main Header */}
      <header className="flex h-16 shrink-0 items-center gap-2 px-4">
        <SidebarTrigger className="-ml-1" />

        <div className="flex-1 flex items-center gap-4">
          <SearchBar
            value={searchTerm}
            onChange={onSearch}
            className="flex-1 max-w-md"
          />
        </div>

        {/* Help Button */}
        <Button
          variant="ghost"
          size="icon"
          className="text-foreground/70 hover:text-foreground hover:bg-accent transition-all duration-200"
          title="Help & Documentation"
          onClick={() => window.open('https://www.aidiagrammaker.com/user-guide', '_blank')}
        >
          <HelpCircle className="w-5 h-5" />
        </Button>
      </header>
    </div>
  )
}
