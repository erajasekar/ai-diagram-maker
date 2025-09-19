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
import { InputField, TextareaField } from './forms/FormField'
import { ErrorMessage } from './forms/ErrorMessage'
import { createWorkspaceAction, updateWorkspaceAction } from '@/app/actions/dashboard-actions'
import { workspaceCacheUtils } from '@/lib/workspace-cache-utils'
import type { WorkspaceDialogProps, WorkspaceFormData, FormErrors } from '@/types/dashboard'


export function WorkspaceDialog({ 
  open, 
  onOpenChange, 
  mode, 
  workspace,
  onSuccess 
}: WorkspaceDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [formData, setFormData] = useState<WorkspaceFormData>({
    name: workspace?.name || '',
    description: workspace?.description || ''
  })
  const [errors, setErrors] = useState<FormErrors>({})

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
          const result = await createWorkspaceAction(form)
          
          // Let the parent component handle cache updates via onSuccess callback
          // This prevents double cache updates and race conditions
          onSuccess?.(result.workspace)
        } else if (workspace) {
          await updateWorkspaceAction(workspace.id, form)
          
          // Invalidate workspace cache
          workspaceCacheUtils.invalidateWorkspaceList()
          
          onSuccess?.()
        }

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
            <InputField
              id="name"
              label="Name"
              value={formData.name}
              onChange={(value) => setFormData(prev => ({ ...prev, name: value }))}
              placeholder="Enter workspace name"
              error={errors.name}
              required
              disabled={isPending}
            />
            
            <TextareaField
              id="description"
              label="Description (optional)"
              value={formData.description}
              onChange={(value) => setFormData(prev => ({ ...prev, description: value }))}
              placeholder="Enter workspace description"
              disabled={isPending}
              rows={3}
            />
            
            <ErrorMessage message={errors.general} variant="block" />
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
