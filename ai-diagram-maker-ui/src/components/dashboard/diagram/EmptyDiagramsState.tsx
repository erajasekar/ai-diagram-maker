'use client'

import { FileText } from 'lucide-react'
import { CreateDiagramButton } from '../header/CreateDiagramButton'

interface EmptyDiagramsStateProps {
  isSearchResult?: boolean
  searchTerm?: string
}

export function EmptyDiagramsState({ 
  isSearchResult = false, 
  searchTerm 
}: EmptyDiagramsStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <FileText className="w-12 h-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-semibold mb-2">
        {isSearchResult ? 'No diagrams found' : 'No diagrams yet'}
      </h3>
      <p className="text-muted-foreground mb-4">
        {isSearchResult 
          ? 'Try adjusting your search terms'
          : 'Create your first diagram to get started'
        }
      </p>
      {!isSearchResult && (
        <CreateDiagramButton />
      )}
    </div>
  )
}
