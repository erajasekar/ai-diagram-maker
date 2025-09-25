'use client'

import { MoreHorizontal, FileText, Edit2, Move, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Diagram } from '@/types/dashboard'

interface DiagramCardMenuProps {
  diagram: Diagram
  onRename: (diagram: Diagram) => void
  onMove: (diagram: Diagram) => void
  onDelete: (diagram: Diagram) => void
}

export function DiagramCardMenu({ 
  diagram, 
  onRename, 
  onMove, 
  onDelete 
}: DiagramCardMenuProps) {
  return (
    <div onClick={(e) => e.preventDefault()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            >
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/diagram/${diagram.id}${diagram.workspace?.id ? `?workspace=${diagram.workspace.id}` : ''}`}>
              <FileText className="w-4 h-4 mr-2" />
              Open
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onRename(diagram)}>
            <Edit2 className="w-4 h-4 mr-2" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onMove(diagram)}>
            <Move className="w-4 h-4 mr-2" />
            Move to...
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onDelete(diagram)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
