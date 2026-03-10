'use client'

import { Key, Copy, Check, AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { API_KEYS_COPY } from './constants'
import type { NewApiKeyDialogProps } from './types'

export function NewApiKeyDialog({
  open,
  onOpenChange,
  keyValue,
  keyName,
  onCopy,
  onClose,
  copied,
}: NewApiKeyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[500px]" showCloseButton={true}>
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Key className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>{API_KEYS_COPY.newKeyDialogTitle}</DialogTitle>
              <DialogDescription>
                {API_KEYS_COPY.newKeyDialogDescription}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {keyName && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{keyName}</span>
            </p>
          )}
          {keyValue && (
            <div className="flex gap-2">
              <Input
                readOnly
                value={keyValue}
                className="font-mono text-sm bg-muted"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={onCopy}
                title={API_KEYS_COPY.copyKeyTitle}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span className="sr-only">
                  {copied ? API_KEYS_COPY.copied : API_KEYS_COPY.copy}
                </span>
              </Button>
            </div>
          )}
          <Alert className="border-amber-500/50 bg-amber-500/5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
            <AlertDescription>
              {API_KEYS_COPY.newKeySecurityWarning}
            </AlertDescription>
          </Alert>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>{API_KEYS_COPY.done}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
