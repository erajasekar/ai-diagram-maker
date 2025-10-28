'use client'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { SearchBar } from './SearchBar'
import { Button } from '@/components/ui/button'
import { HelpCircle } from 'lucide-react'

interface DashboardHeaderProps {
  searchTerm: string
  onSearch: (term: string) => void
}

export function DashboardHeader({ searchTerm, onSearch }: DashboardHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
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
  )
}
