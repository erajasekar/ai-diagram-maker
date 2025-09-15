'use client'

import { DiagramGrid } from '../diagram/DiagramGrid'
import type { Diagram } from '@/types/dashboard'

interface DashboardMainSectionProps {
  title: string
  diagrams: Diagram[]
  isSearchResult?: boolean
  searchTerm?: string
  onRenameDiagram: (diagram: Diagram) => void
  onMoveDiagram: (diagram: Diagram) => void
  onDeleteDiagram: (diagram: Diagram) => void
}

export function DashboardMainSection({ 
  title,
  diagrams, 
  isSearchResult = false,
  searchTerm,
  onRenameDiagram, 
  onMoveDiagram, 
  onDeleteDiagram 
}: DashboardMainSectionProps) {
  return (
    <main className="flex-1 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted-foreground">
          {diagrams.length} diagram{diagrams.length !== 1 ? 's' : ''}
        </p>
      </div>

      <DiagramGrid
        diagrams={diagrams}
        isSearchResult={isSearchResult}
        searchTerm={searchTerm}
        onRenameDiagram={onRenameDiagram}
        onMoveDiagram={onMoveDiagram}
        onDeleteDiagram={onDeleteDiagram}
      />
    </main>
  )
}
