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
import type { DeleteConfirmDialogProps, Workspace, Diagram } from '@/types/dashboard'


export function DeleteConfirmDialog({ 
  open, 
  type, 
  item, 
  onClose, 
  onConfirm 
}: DeleteConfirmDialogProps) {
  if (!item) return null

  const isWorkspaceItem = type === 'workspace'
  const workspace = isWorkspaceItem ? item as Workspace : null
  const diagram = !isWorkspaceItem ? item as Diagram : null

  const itemName = isWorkspaceItem ? workspace?.name : diagram?.title
  const warningMessage = isWorkspaceItem 
    ? `This will permanently delete the workspace "${workspace?.name}" and all ${workspace?.diagramCount || 0} diagrams inside it.`
    : `This will permanently delete the diagram "${diagram?.title}".`

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle className="text-left">
                Delete {isWorkspaceItem ? 'Workspace' : 'Diagram'}
              </DialogTitle>
              <DialogDescription className="text-left">
                This action cannot be undone.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="py-4">
          <p className="text-sm text-muted-foreground mb-4">
            {warningMessage}
          </p>
          
          {isWorkspaceItem && workspace?.diagramCount && workspace.diagramCount > 0 && (
            <div className="bg-destructive/5 border border-destructive/20 rounded-md p-3">
              <p className="text-sm text-destructive font-medium">
                ⚠️ Warning: This workspace contains {workspace.diagramCount} diagram{workspace.diagramCount !== 1 ? 's' : ''}
              </p>
              <p className="text-sm text-destructive/80 mt-1">
                All diagrams will be permanently deleted along with the workspace.
              </p>
            </div>
          )}
          
          <div className="mt-4 p-3 bg-muted/50 rounded-md">
            <p className="text-sm font-medium text-foreground">
              {isWorkspaceItem ? 'Workspace:' : 'Diagram:'} {itemName}
            </p>
            {isWorkspaceItem && workspace?.description && (
              <p className="text-sm text-muted-foreground mt-1">
                {workspace.description}
              </p>
            )}
            {diagram && (
              <p className="text-sm text-muted-foreground mt-1">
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
            Delete {isWorkspaceItem ? 'Workspace' : 'Diagram'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
