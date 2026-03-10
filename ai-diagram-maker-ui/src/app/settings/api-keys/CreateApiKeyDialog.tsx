'use client'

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
import { Button } from '@/components/ui/button'
import { API_KEYS_COPY } from './constants'
import type { CreateApiKeyDialogProps } from './types'

export function CreateApiKeyDialog({
  open,
  onOpenChange,
  name,
  onNameChange,
  onSubmit,
  isCreating,
}: CreateApiKeyDialogProps) {
  const handleSubmit = () => onSubmit(name)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{API_KEYS_COPY.createDialogTitle}</DialogTitle>
          <DialogDescription>
            {API_KEYS_COPY.createDialogDescription}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="api-key-name">{API_KEYS_COPY.nameLabel}</Label>
            <Input
              id="api-key-name"
              placeholder={API_KEYS_COPY.namePlaceholder}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {API_KEYS_COPY.cancel}
          </Button>
          <Button onClick={handleSubmit} disabled={isCreating}>
            {isCreating ? API_KEYS_COPY.creating : API_KEYS_COPY.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
