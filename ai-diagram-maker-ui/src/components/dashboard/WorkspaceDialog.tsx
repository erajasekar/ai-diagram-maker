'use client'

import React, { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createWorkspaceAction, updateWorkspaceAction } from '@/app/actions/dashboard-actions'

interface Workspace {
  id: string
  name: string
  description: string | null
  diagramCount: number
  lastActivity: Date
  createdAt: Date
  updatedAt: Date
}

interface WorkspaceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'create' | 'edit'
  workspace?: Workspace
  onSuccess?: () => void
}

export function WorkspaceDialog({ 
  open, 
  onOpenChange, 
  mode, 
  workspace,
  onSuccess 
}: WorkspaceDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [formData, setFormData] = useState({
    name: workspace?.name || '',
    description: workspace?.description || ''
  })
  const [errors, setErrors] = useState<{ name?: string; general?: string }>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (!formData.name.trim()) {
      setErrors({ name: 'Workspace name is required' })
      return
    }

    startTransition(async () => {
      try {
        const form = new FormData()
        form.append('name', formData.name.trim())
        form.append('description', formData.description.trim())

        if (mode === 'create') {
          await createWorkspaceAction(form)
        } else if (workspace) {
          await updateWorkspaceAction(workspace.id, form)
        }

        onSuccess?.()
        onOpenChange(false)
        setFormData({ name: '', description: '' })
      } catch (error) {
        setErrors({ 
          general: error instanceof Error ? error.message : 'An error occurred' 
        })
      }
    })
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setFormData({ name: '', description: '' })
      setErrors({})
    }
    onOpenChange(newOpen)
  }

  React.useEffect(() => {
    if (open && workspace && mode === 'edit') {
      setFormData({
        name: workspace.name,
        description: workspace.description || ''
      })
    } else if (open && mode === 'create') {
      setFormData({ name: '', description: '' })
    }
  }, [open, workspace, mode])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? 'Create Workspace' : 'Edit Workspace'}
            </DialogTitle>
            <DialogDescription>
              {mode === 'create' 
                ? 'Create a new workspace to organize your diagrams.'
                : 'Update your workspace details.'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter workspace name"
                className={errors.name ? 'border-red-500' : ''}
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name}</p>
              )}
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter workspace description"
                rows={3}
              />
            </div>
            
            {errors.general && (
              <p className="text-sm text-red-500">{errors.general}</p>
            )}
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : (mode === 'create' ? 'Create' : 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
