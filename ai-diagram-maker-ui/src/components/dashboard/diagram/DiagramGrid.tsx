'use client'

import { DiagramCard } from './DiagramCard'
import { EmptyDiagramsState } from './EmptyDiagramsState'
import type { Diagram } from '@/types/dashboard'

interface DiagramGridProps {
  diagrams: Diagram[]
  isSearchResult?: boolean
  searchTerm?: string
  onRenameDiagram: (diagram: Diagram) => void
  onMoveDiagram: (diagram: Diagram) => void
  onDeleteDiagram: (diagram: Diagram) => void
}

export function DiagramGrid({ 
  diagrams, 
  isSearchResult = false,
  searchTerm,
  onRenameDiagram, 
  onMoveDiagram, 
  onDeleteDiagram 
}: DiagramGridProps) {
  if (diagrams.length === 0) {
    return (
      <EmptyDiagramsState 
        isSearchResult={isSearchResult} 
        searchTerm={searchTerm} 
      />
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {diagrams.map((diagram) => (
        <DiagramCard
          key={diagram.id}
          diagram={diagram}
          onRename={onRenameDiagram}
          onMove={onMoveDiagram}
          onDelete={onDeleteDiagram}
        />
      ))}
    </div>
  )
}
