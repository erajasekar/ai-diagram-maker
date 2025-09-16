'use client'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { SearchBar } from './SearchBar'
import { CreateDiagramButton } from './CreateDiagramButton'
import { CreditCounter } from '../CreditDisplay'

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
        
        <CreditCounter className="hidden sm:flex" />
        <CreateDiagramButton />
      </div>
    </header>
  )
}
