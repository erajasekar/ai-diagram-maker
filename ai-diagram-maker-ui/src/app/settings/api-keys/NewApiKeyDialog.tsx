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

interface NewApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  keyValue: string | null
  keyName: string
  onCopy: () => void
  onClose: () => void
  copied: boolean
}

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
              <DialogTitle>API key created</DialogTitle>
              <DialogDescription>
                Copy your key now. It won&apos;t be shown again.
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
                title="Copy key"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span className="sr-only">{copied ? 'Copied' : 'Copy'}</span>
              </Button>
            </div>
          )}
          <Alert className="border-amber-500/50 bg-amber-500/5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
            <AlertDescription>
              Store this key securely. Anyone with this key can access your
              account. Do not share it or commit it to version control.
            </AlertDescription>
          </Alert>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
