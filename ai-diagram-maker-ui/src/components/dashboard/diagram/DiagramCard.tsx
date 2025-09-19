'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DiagramCardMenu } from './DiagramCardMenu'
import type { Diagram } from '@/types/dashboard'

interface DiagramCardProps {
  diagram: Diagram
  onRename: (diagram: Diagram) => void
  onMove: (diagram: Diagram) => void
  onDelete: (diagram: Diagram) => void
}

export function DiagramCard({ 
  diagram, 
  onRename, 
  onMove, 
  onDelete 
}: DiagramCardProps) {
  return (
    <Card className="group hover:shadow-md transition-all duration-200 hover:scale-105 cursor-pointer">
      <Link 
        href={`/diagram/${diagram.id}${diagram.workspace?.id ? `?workspace=${diagram.workspace.id}` : ''}`} 
        className="block focus:outline-none focus-visible:outline-none"
        aria-label={`Open diagram: ${diagram.title}`}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors duration-200 relative">
              {diagram.title}
            </CardTitle>
            <DiagramCardMenu
              diagram={diagram}
              onRename={onRename}
              onMove={onMove}
              onDelete={onDelete}
            />
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {diagram.workspace?.name || 'Unknown'} • {formatDistanceToNow(new Date(diagram.updatedAt), { addSuffix: true })}
            </p>
          </div>
        </CardContent>
      </Link>
    </Card>
  )
}
