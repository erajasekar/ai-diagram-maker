'use client'

import { AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface DisconnectConnectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  isLoading?: boolean
  connectionName: string
  affectedWorkspacesCount?: number
}

/**
 * DisconnectConnectionDialog Component
 * 
 * Confirmation dialog for disconnecting a GitHub connection.
 * Shows warning about affected workspaces and requires explicit confirmation.
 * 
 * @param open - Whether the dialog is open
 * @param onOpenChange - Callback when dialog open state changes
 * @param onConfirm - Callback when user confirms disconnection
 * @param isLoading - Whether the disconnection is in progress
 * @param connectionName - Display name of the connection being disconnected
 * @param affectedWorkspacesCount - Number of workspaces that will be affected
 */
export function DisconnectConnectionDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
  connectionName,
  affectedWorkspacesCount = 0,
}: DisconnectConnectionDialogProps) {
  const handleConfirm = () => {
    onConfirm()
  }

  const handleCancel = () => {
    if (!isLoading) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Disconnect GitHub Account?</DialogTitle>
              <DialogDescription className="text-sm mt-1">
                This action will deactivate your connection
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Connection Name */}
          <div className="rounded-lg border bg-muted/50 p-4">
            <p className="text-sm font-medium mb-1">Connection</p>
            <p className="text-sm text-muted-foreground">{connectionName}</p>
          </div>

          {/* Warning about affected workspaces */}
          {affectedWorkspacesCount > 0 && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium text-sm mb-1">Impact on Workspaces</p>
                <p className="text-xs text-muted-foreground">
                  {affectedWorkspacesCount} {affectedWorkspacesCount === 1 ? 'workspace' : 'workspaces'} currently use{affectedWorkspacesCount === 1 ? 's' : ''} repositories from this connection. 
                  You will need to reconnect or select a different repository for {affectedWorkspacesCount === 1 ? 'this workspace' : 'these workspaces'}.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Explanation */}
          <div className="rounded-lg bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              <strong>What happens when you disconnect:</strong>
            </p>
            <ul className="text-sm text-muted-foreground mt-2 space-y-1.5 list-disc list-inside marker:text-primary">
              <li>Connection will be marked as inactive</li>
              <li>Workspace associations will remain in database</li>
              <li>You can reconnect the same account later</li>
              <li>No data will be permanently deleted</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
          >
            {isLoading ? 'Disconnecting...' : 'Disconnect'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

