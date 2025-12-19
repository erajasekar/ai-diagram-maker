'use client'

import { AlertCircle, ExternalLink, RefreshCw, CheckCircle2, Clock } from 'lucide-react'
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
  connectionName: string
  affectedWorkspaces: number
  githubSettingsUrl?: string
  isPolling?: boolean
  pollingTimeout?: boolean
  onOpenGitHubSettings: () => void
  onManualCleanup: () => void
  isManualCleanupLoading?: boolean
}

/**
 * DisconnectConnectionDialog Component
 * 
 * Guides users through proper GitHub App uninstall process with:
 * - Step-by-step uninstall instructions
 * - Affected workspaces warning
 * - "Open GitHub Settings" button
 * - Status polling indicator
 * - Manual cleanup fallback option (appears after timeout)
 * 
 * Design:
 * - User clicks "Open GitHub Settings" to visit GitHub
 * - User uninstalls the app on GitHub
 * - Webhook triggers automatic deletion
 * - UI polls for deletion (every 5 seconds, max 2 minutes)
 * - If webhook times out, "Manual Cleanup" button appears
 * 
 * @param open - Whether the dialog is open
 * @param onOpenChange - Callback when dialog open state changes
 * @param connectionName - Display name of the connection
 * @param affectedWorkspaces - Number of workspaces using repositories from this connection
 * @param githubSettingsUrl - URL to GitHub App installation settings
 * @param isPolling - Whether status polling is in progress
 * @param pollingTimeout - Whether polling has timed out (show manual cleanup option)
 * @param onOpenGitHubSettings - Callback to open GitHub settings in new window
 * @param onManualCleanup - Callback to trigger manual cleanup
 * @param isManualCleanupLoading - Whether manual cleanup is in progress
 */
export function DisconnectConnectionDialog({
  open,
  onOpenChange,
  connectionName,
  affectedWorkspaces,
  githubSettingsUrl,
  isPolling = false,
  pollingTimeout = false,
  onOpenGitHubSettings,
  onManualCleanup,
  isManualCleanupLoading = false,
}: DisconnectConnectionDialogProps) {
  const handleCancel = () => {
    if (!isPolling && !isManualCleanupLoading) {
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Disconnect GitHub Connection?</DialogTitle>
              <DialogDescription className="text-sm mt-1">
                Follow the steps below to disconnect your GitHub account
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
          {affectedWorkspaces > 0 && (
            <Alert className="border-yellow-200 bg-yellow-50 dark:border-yellow-900/50 dark:bg-yellow-900/10">
              <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
              <AlertDescription>
                <p className="font-medium text-sm mb-1 text-yellow-900 dark:text-yellow-100">
                  Impact on Workspaces
                </p>
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  {affectedWorkspaces} {affectedWorkspaces === 1 ? 'workspace uses' : 'workspaces use'} repositories from this connection. 
                  You&apos;ll need to reconnect or select a different repository for {affectedWorkspaces === 1 ? 'this workspace' : 'these workspaces'}.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Uninstall Instructions */}
          {!isPolling && !pollingTimeout && (
            <div className="rounded-lg bg-muted/30 p-4">
              <p className="text-sm font-medium mb-3">How to Disconnect:</p>
              <ol className="text-sm space-y-2 list-decimal list-inside marker:font-medium marker:text-primary">
                <li>Click &quot;Open GitHub Settings&quot; below</li>
                <li>Scroll down to danger zone to uninstall app</li>
                <li>Click &quot;Uninstall&quot; or &quot;Configure&quot; → &quot;Uninstall&quot;</li>
              </ol>
              <p className="text-xs text-muted-foreground mt-3">
                Once you uninstall the app on GitHub, we&apos;ll automatically remove the connection and clean up all data.
              </p>
            </div>
          )}

          {/* Polling Status */}
          {isPolling && !pollingTimeout && (
            <Alert className="border-blue-200 bg-blue-50 dark:border-blue-900/50 dark:bg-blue-900/10">
              <RefreshCw className="h-4 w-4 text-blue-600 dark:text-blue-400 animate-spin" />
              <AlertDescription>
                <p className="font-medium text-sm text-blue-900 dark:text-blue-100">
                  Waiting for GitHub App uninstall...
                </p>
                <p className="text-xs text-blue-800 dark:text-blue-200 mt-1">
                  After you uninstall the app on GitHub, this dialog will automatically close. 
                  This usually takes less than 30 seconds.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Timeout - Manual Cleanup Option */}
          {pollingTimeout && (
            <Alert className="border-yellow-200 bg-yellow-50 dark:border-yellow-900/50 dark:bg-yellow-900/10">
              <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
              <AlertDescription>
                <p className="font-medium text-sm mb-1 text-yellow-900 dark:text-yellow-100">
                  Taking Longer Than Expected
                </p>
                <p className="text-xs text-yellow-800 dark:text-yellow-200 mb-3">
                  We haven&apos;t received confirmation from GitHub yet. This can happen if:
                </p>
                <ul className="text-xs text-yellow-800 dark:text-yellow-200 space-y-1 list-disc list-inside ml-2 mb-3">
                  <li>You haven&apos;t uninstalled the app on GitHub yet</li>
                  <li>GitHub&apos;s notification system is experiencing delays</li>
                </ul>
                <p className="text-xs text-yellow-800 dark:text-yellow-200">
                  If you&apos;ve already uninstalled the app, you can use manual cleanup below to complete the disconnection.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Success State (handled by parent - dialog closes automatically) */}
        </div>

        <DialogFooter className="gap-2 sm:gap-2 flex-col sm:flex-row">
          {!isPolling && !pollingTimeout && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isManualCleanupLoading}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={onOpenGitHubSettings}
                disabled={!githubSettingsUrl}
                className="w-full sm:w-auto"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open GitHub Settings
              </Button>
            </>
          )}

          {isPolling && !pollingTimeout && (
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled
              className="w-full sm:w-auto"
            >
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Waiting for confirmation...
            </Button>
          )}

          {pollingTimeout && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isManualCleanupLoading}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={onManualCleanup}
                disabled={isManualCleanupLoading}
                className="w-full sm:w-auto"
              >
                {isManualCleanupLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Cleaning up...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Manual Cleanup
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

