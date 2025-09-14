'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertTriangle } from 'lucide-react'

interface Workspace {
  id: string
  name: string
  description: string | null
  diagramCount: number
  lastActivity: Date
  createdAt: Date
  updatedAt: Date
}

interface Diagram {
  id: string
  title: string
  updatedAt: Date
  createdAt: Date
  workspaceId?: string
  workspace?: {
    id: string
    name: string
  }
  revisions?: Array<{
    id: string
    version: number
    diagramCode: string
    createdAt: Date
  }>
}

interface DeleteConfirmDialogProps {
  open: boolean
  type: 'workspace' | 'diagram'
  item?: Workspace | Diagram
  onClose: () => void
  onConfirm: () => void
}

export function DeleteConfirmDialog({ 
  open, 
  type, 
  item, 
  onClose, 
  onConfirm 
}: DeleteConfirmDialogProps) {
  if (!item) return null

  const isWorkspace = type === 'workspace'
  const workspace = isWorkspace ? item as Workspace : null
  const diagram = !isWorkspace ? item as Diagram : null

  const itemName = isWorkspace ? workspace?.name : diagram?.title
  const warningMessage = isWorkspace 
    ? `This will permanently delete the workspace "${workspace?.name}" and all ${workspace?.diagramCount || 0} diagrams inside it.`
    : `This will permanently delete the diagram "${diagram?.title}".`

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <DialogTitle className="text-left">
                Delete {isWorkspace ? 'Workspace' : 'Diagram'}
              </DialogTitle>
              <DialogDescription className="text-left">
                This action cannot be undone.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="py-4">
          <p className="text-sm text-gray-600 mb-4">
            {warningMessage}
          </p>
          
          {isWorkspace && workspace?.diagramCount && workspace.diagramCount > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-800 font-medium">
                ⚠️ Warning: This workspace contains {workspace.diagramCount} diagram{workspace.diagramCount !== 1 ? 's' : ''}
              </p>
              <p className="text-sm text-red-700 mt-1">
                All diagrams will be permanently deleted along with the workspace.
              </p>
            </div>
          )}
          
          <div className="mt-4 p-3 bg-gray-50 rounded-md">
            <p className="text-sm font-medium text-gray-900">
              {isWorkspace ? 'Workspace:' : 'Diagram:'} {itemName}
            </p>
            {isWorkspace && workspace?.description && (
              <p className="text-sm text-gray-600 mt-1">
                {workspace.description}
              </p>
            )}
            {diagram && (
              <p className="text-sm text-gray-600 mt-1">
                from <strong>{diagram.workspace?.name || 'Unknown'}</strong>
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Delete {isWorkspace ? 'Workspace' : 'Diagram'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
