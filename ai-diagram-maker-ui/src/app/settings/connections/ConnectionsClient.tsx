'use client'

import { useEffect, useState, useTransition } from 'react'
import { Github, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { ConnectionCard } from '@/components/github/connection-card'
import { EmptyConnectionsState } from '@/components/github/empty-connections-state'
import { getSourceControlConnectionsAction } from '@/app/actions/source-control-actions'
import { initiateGitHubAppInstallAction } from '@/app/actions/github-app-actions'
import { toast } from 'sonner'
import type { Connection } from '@/types/source-control'

const CONNECTIONS_RETURN_PATH = '/settings/connections'

/**
 * Connections Client Component
 *
 * Client-side logic for managing GitHub connections.
 */
export function ConnectionsClient() {
  const [connections, setConnections] = useState<Connection[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | undefined>()
  const [isConnecting, startConnecting] = useTransition()
  const [isRefreshing, startRefreshing] = useTransition()

  // Load connections on mount
  const loadConnections = async () => {
    try {
      setError(undefined)
      const result = await getSourceControlConnectionsAction('github')

      if (result.success) {
        setConnections(result.data)
      } else {
        setError(result.error)
      }
    } catch (err) {
      console.error('Error loading connections:', err)
      setError('An unexpected error occurred while loading connections')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadConnections()
  }, [])

  // Handle refresh connections
  const handleRefresh = () => {
    startRefreshing(async () => {
      await loadConnections()
      toast.success('Connections refreshed')
    })
  }

  // Handle connect GitHub account
  const handleConnect = () => {
    startConnecting(async () => {
      try {
        const result = await initiateGitHubAppInstallAction(undefined, CONNECTIONS_RETURN_PATH)

        if (result.success) {
          // Open GitHub App installation page in new tab
          const newWindow = window.open(result.data.installUrl, '_blank', 'width=800,height=800')

          if (!newWindow) {
            // Popup was blocked, fallback to same window
            window.location.href = result.data.installUrl
          }
        } else {
          toast.error(result.error || 'Failed to initiate GitHub App installation')
        }
      } catch (err) {
        console.error('Error connecting GitHub:', err)
        toast.error('An unexpected error occurred. Please try again.')
      }
    })
  }

  // Handle successful connection (via window message)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Verify the message is from our app
      if (event.origin !== window.location.origin) {
        return
      }

      if (event.data?.type === 'github-installation-complete') {
        toast.success('GitHub account connected successfully')
        loadConnections()
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  // Handle disconnection
  const handleDisconnected = () => {
    loadConnections()
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b pb-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">GitHub Connections</h1>
              <p className="text-muted-foreground">
                Manage your connected GitHub accounts and view repository access
              </p>
            </div>

            {/* Refresh Button */}
            {connections.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh connections"
              >
                <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="sr-only">Refresh connections</span>
              </Button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-xl border p-6">
                <div className="flex items-start gap-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-3">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <Alert variant="destructive">
            <AlertDescription>
              <p className="font-medium text-sm mb-1">Failed to load connections</p>
              <p className="text-xs mb-3">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsLoading(true)
                  loadConnections()
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Empty State */}
        {!isLoading && !error && connections.length === 0 && (
          <EmptyConnectionsState onConnect={handleConnect} />
        )}

        {/* Connections List */}
        {!isLoading && !error && connections.length > 0 && (
          <div className="space-y-6">
            {/* Connect Another Account Button */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {connections.length} {connections.length === 1 ? 'connection' : 'connections'} found
              </p>
              <Button
                onClick={handleConnect}
                disabled={isConnecting}
                className="gap-2"
              >
                <Github className="h-4 w-4" />
                Connect Another Account
              </Button>
            </div>

            {/* Connection Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {connections.map((connection) => (
                <ConnectionCard
                  key={connection.id}
                  connection={connection}
                  onDisconnected={handleDisconnected}
                />
              ))}
            </div>

            {/* Help Text */}
            <div className="rounded-lg bg-muted/50 p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Need help managing your connections?{' '}
                <a
                  href="https://www.aidiagrammaker.com/user-guide#github-connections"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View the user guide
                </a>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
