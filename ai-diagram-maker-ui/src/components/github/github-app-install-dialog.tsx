'use client'

import React, { useState, useTransition, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert } from '@/components/ui/alert'
import { Github, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { initiateGitHubAppInstallAction } from '@/app/actions/github-app-actions'

export interface GitHubAppInstallDialogProps {
  /**
   * Whether the dialog is open
   */
  open: boolean
  /**
   * Callback when dialog open state changes
   */
  onOpenChange: (open: boolean) => void
  /**
   * Optional workspace ID to associate after installation
   */
  workspaceId?: string
  /**
   * Optional URL to redirect to after installation
   */
  returnUrl?: string
  /**
   * Callback when installation completes successfully
   */
  onSuccess?: (connectionId: string) => void
}

/**
 * GitHubAppInstallDialog Component
 * 
 * Provides a dialog for users to install the GitHub App on their account/organization.
 * Handles the installation flow initiation and redirects to GitHub.
 * 
 * Installation Flow:
 * 1. User clicks "Install GitHub App"
 * 2. Server generates CSRF state and installation URL
 * 3. User is redirected to GitHub to install app
 * 4. GitHub redirects back to callback route after installation
 * 5. Callback route validates state and creates connection
 * 6. User returns to app with GitHub connected
 * 
 * @example
 * ```tsx
 * const [showDialog, setShowDialog] = useState(false)
 * 
 * <GitHubAppInstallDialog
 *   open={showDialog}
 *   onOpenChange={setShowDialog}
 *   workspaceId={workspaceId}
 *   onSuccess={(connectionId) => {
 *     console.log('GitHub App installed:', connectionId)
 *   }}
 * />
 * ```
 */
export function GitHubAppInstallDialog({
  open,
  onOpenChange,
  workspaceId,
  returnUrl,
  onSuccess,
}: GitHubAppInstallDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>(undefined)

  // Monitor for installation completion via window messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Verify the message is from our app
      if (event.origin !== window.location.origin) {
        return
      }

      if (event.data?.type === 'github-installation-complete') {
        const { connectionId } = event.data
        console.log('[RAJA] GitHub installation complete:', connectionId)
        
        // Close the dialog
        onOpenChange(false)
        
        // Notify parent component
        if (onSuccess && connectionId) {
          onSuccess(connectionId)
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [onOpenChange, onSuccess])

  const handleInstall = () => {
    startTransition(async () => {
      try {
        setError(undefined)

        // Initiate GitHub App installation flow
        const result = await initiateGitHubAppInstallAction(workspaceId, returnUrl)

        if (result.success) {
          // Open GitHub App installation page in new tab
          const newWindow = window.open(result.data.installUrl, '_blank', 'width=800,height=800')
          
          if (!newWindow) {
            // Popup was blocked, fallback to same window
            window.location.href = result.data.installUrl
          }
        } else {
          setError(result.error || 'Failed to initiate GitHub App installation')
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred. Please try again.'
        )
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10">
              <Github className="size-5 text-primary" />
            </div>
            <div>
              <DialogTitle>Connect GitHub Account</DialogTitle>
              <DialogDescription className="text-sm">
                Access your private repositories
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Key Features */}
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle className="size-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium">Secure & Private</p>
                <p className="text-muted-foreground">Tokens are never stored permanently</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium">Full Control</p>
                <p className="text-muted-foreground">Choose which repositories to grant access</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-4 text-primary mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium">Easy Setup</p>
                <p className="text-muted-foreground">One-time installation per account</p>
              </div>
            </div>
          </div>

          {/* Process Info */}
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-sm font-medium mb-2">Installation Steps</p>
            <ol className="text-sm text-muted-foreground space-y-1.5 list-decimal list-inside marker:font-medium">
              <li>GitHub opens in a new tab</li>
              <li>Select account or organization</li>
              <li>Choose repositories to access</li>
              <li>Return here to continue</li>
            </ol>
          </div>

          {/* Error display */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <div className="ml-2">
                <p className="text-sm font-medium">Installation Failed</p>
                <p className="text-xs mt-0.5">{error}</p>
              </div>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleInstall}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Opening GitHub...
              </>
            ) : (
              <>
                <Github className="size-4 mr-2" />
                Connect Account
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

