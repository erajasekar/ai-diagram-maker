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
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center justify-center size-12 rounded-full bg-primary/10">
              <Github className="size-6 text-primary" />
            </div>
            <DialogTitle className="text-2xl">Connect GitHub</DialogTitle>
          </div>
          <DialogDescription className="text-base leading-relaxed">
            Install the AI Diagram Maker GitHub App to access your private repositories
            for diagram generation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Features */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Secure Access</p>
                <p className="text-sm text-muted-foreground">
                  Installation tokens are generated on-demand and never stored
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Organization Support</p>
                <p className="text-sm text-muted-foreground">
                  Install on personal accounts or organizations
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle className="size-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Granular Permissions</p>
                <p className="text-sm text-muted-foreground">
                  Choose which repositories the app can access
                </p>
              </div>
            </div>
          </div>

          {/* What happens next */}
          <div className="border-t pt-4">
            <p className="text-sm font-medium mb-2">What happens next:</p>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>GitHub will open in a new tab</li>
              <li>Choose your account or organization</li>
              <li>Select repositories to grant access</li>
              <li>Return here to select a repository</li>
            </ol>
          </div>

          {/* Error display */}
          {error && (
            <Alert variant="destructive" className="mt-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="size-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium">Installation Failed</p>
                  <p className="text-sm">{error}</p>
                </div>
              </div>
            </Alert>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleInstall}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Opening GitHub...
              </>
            ) : (
              <>
                <Github className="size-4 mr-2" />
                Install GitHub App
              </>
            )}
          </Button>
        </DialogFooter>

        {/* Security note */}
        <div className="mt-2 pt-4 border-t">
          <p className="text-xs text-muted-foreground text-center">
            We will never store your GitHub credentials or access your code without permission.
            <br />
            You can revoke access anytime from your GitHub settings.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

