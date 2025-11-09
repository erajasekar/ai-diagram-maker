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
import { Alert } from '@/components/ui/alert'
import { Github } from 'lucide-react'
import { initiateGitHubOAuthAction } from '@/app/actions/github-oauth-actions'

export interface GitHubOAuthDialogProps {
  /**
   * Controls whether the dialog is open
   */
  open: boolean
  /**
   * Callback when dialog open state changes
   */
  onOpenChange: (open: boolean) => void
  /**
   * Optional workspace ID to associate after OAuth completion
   */
  workspaceId?: string
  /**
   * Callback after successful OAuth initiation
   */
  onSuccess?: () => void
}

/**
 * GitHubOAuthDialog Component
 * 
 * Reusable dialog for initiating GitHub OAuth flow for private repository access.
 * Can be used from multiple entry points: chat interface, workspace settings, profile settings.
 * 
 * @example
 * ```tsx
 * const [open, setOpen] = useState(false)
 * 
 * <GitHubOAuthDialog
 *   open={open}
 *   onOpenChange={setOpen}
 *   workspaceId={workspaceId}
 *   onSuccess={() => console.log('OAuth initiated')}
 * />
 * ```
 */
export function GitHubOAuthDialog({
  open,
  onOpenChange,
  workspaceId,
  onSuccess,
}: GitHubOAuthDialogProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>(undefined)

  const handleConnect = () => {
    setError(undefined)

    startTransition(async () => {
      try {
        console.log('[RAJA] Initiating GitHub OAuth from dialog', workspaceId ? `for workspace: ${workspaceId}` : '')
        
        const result = await initiateGitHubOAuthAction(workspaceId)

        if (result.success) {
          console.log('[RAJA] OAuth URL generated, redirecting user')
          
          // Redirect user to GitHub OAuth authorization page
          window.location.href = result.data.authUrl
          
          // Call success callback
          onSuccess?.()
        } else {
          console.error('[RAJA] Failed to initiate OAuth:', result.error)
          setError(result.error || 'Failed to connect to GitHub')
        }
      } catch (err) {
        console.error('[RAJA] Error during OAuth initiation:', err)
        setError(err instanceof Error ? err.message : 'An unexpected error occurred')
      }
    })
  }

  const handleClose = () => {
    if (!isPending) {
      onOpenChange(false)
      setError(undefined)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Github className="size-5" />
            Connect GitHub Account
          </DialogTitle>
          <DialogDescription>
            Connect your GitHub account to access private repositories for diagram generation.
            You&apos;ll be redirected to GitHub to authorize access.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              This will allow the app to:
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground pl-4">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Access your private repositories</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Read repository files and structure</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>List branches and repository metadata</span>
              </li>
            </ul>
          </div>

          {error && (
            <Alert variant="destructive" className="mt-2">
              {error}
            </Alert>
          )}

          <div className="border-t pt-3 mt-2">
            <p className="text-xs text-muted-foreground">
              Your access tokens are encrypted and stored securely. 
              You can disconnect at any time from your account settings.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConnect}
            disabled={isPending}
            className="gap-2"
          >
            {isPending ? (
              'Connecting...'
            ) : (
              <>
                <Github className="size-4" />
                Connect GitHub
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

