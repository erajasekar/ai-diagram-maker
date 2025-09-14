'use client'

import { useState, useTransition, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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

interface DiagramDialogProps {
  open: boolean
  mode: 'rename' | 'move'
  diagram?: Diagram
  workspaces: Workspace[]
  onClose: () => void
  onRename: (diagramId: string, newTitle: string) => void
  onMove: (diagramId: string, newWorkspaceId: string) => void
}

export function DiagramDialog({ 
  open, 
  mode, 
  diagram, 
  workspaces, 
  onClose, 
  onRename, 
  onMove 
}: DiagramDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [title, setTitle] = useState('')
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!diagram) return

    if (mode === 'rename') {
      if (!title.trim()) {
        setError('Diagram title is required')
        return
      }
      
      startTransition(() => {
        onRename(diagram.id, title.trim())
        onClose()
      })
    } else if (mode === 'move') {
      if (!selectedWorkspaceId) {
        setError('Please select a workspace')
        return
      }
      
      if (selectedWorkspaceId === (diagram.workspace?.id || diagram.workspaceId)) {
        setError(`Diagram is already in this workspace: ${workspaces.find(w => w.id === (diagram.workspace?.id || diagram.workspaceId))?.name}`)
        return
      }
      
      startTransition(() => {
        onMove(diagram.id, selectedWorkspaceId)
        onClose()
      })
    }
  }

  const handleClose = () => {
    onClose()
    setTitle('')
    setSelectedWorkspaceId('')
    setError(null)
  }

  // Update form data when dialog opens
  useEffect(() => {
    if (diagram && open) {
      setTitle(diagram.title)
      setSelectedWorkspaceId(diagram.workspace?.id || diagram.workspaceId || '')
    } else {
      setTitle('')
      setSelectedWorkspaceId('')
    }
    setError(null)
  }, [diagram, open])

  const currentWorkspace = diagram ? workspaces.find(w => w.id === (diagram.workspace?.id || diagram.workspaceId)) : undefined

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {mode === 'rename' ? 'Rename Diagram' : 'Move Diagram'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'rename' 
              ? 'Enter a new name for your diagram.'
              : 'Select a workspace to move your diagram to.'
            }
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'rename' ? (
            <div className="space-y-2">
              <Label htmlFor="title">Diagram Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter diagram title..."
                disabled={isPending}
                required
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="workspace">Move to Workspace</Label>
              <Select 
                value={selectedWorkspaceId} 
                onValueChange={setSelectedWorkspaceId}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select workspace..." />
                </SelectTrigger>
                <SelectContent>
                  {workspaces.map((workspace: Workspace) => (
                    <SelectItem key={workspace.id} value={workspace.id}>
                      {workspace.name}
                      <span className="ml-auto text-xs text-muted-foreground">
                        {workspace.diagramCount} diagrams
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {diagram && (
                <p className="text-sm text-muted-foreground">
                  Currently in: <span className="font-medium">{diagram.workspace?.name || 'Unknown'}</span>
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
              {error}
            </div>
          )}

          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleClose}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending 
                ? (mode === 'rename' ? 'Renaming...' : 'Moving...')
                : (mode === 'rename' ? 'Rename' : 'Move Diagram')
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
