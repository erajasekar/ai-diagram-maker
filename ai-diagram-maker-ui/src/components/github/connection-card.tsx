'use client'

import { useState, useTransition, useEffect, useRef } from 'react'
import { Github, ChevronDown, ChevronUp, CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConnectionDetails } from './connection-details'
import { DisconnectConnectionDialog } from './disconnect-connection-dialog'
import {
  getConnectionWithRepositoriesAndWorkspacesAction,
  listRepositoriesForConnectionAction,
} from '@/app/actions/source-control-actions'
import { toast } from 'sonner'
import type { Connection, Repository } from '@/types/source-control'

interface ConnectionCardProps {
  connection: Connection
  onDisconnected?: () => void
}

interface RepositoryWithWorkspaces extends Repository {
  workspaces: Array<{
    id: string
    name: string
  }>
}

/**
 * ConnectionCard Component
 * 
 * Displays individual GitHub connection with:
 * - Provider icon and account/organization name
 * - Connection status indicator (active/inactive)
 * - Repository count badge
 * - Last updated timestamp
 * - Expand/collapse for details view
 * - Disconnect button
 * 
 * @param connection - The source control connection to display
 * @param onDisconnected - Callback when connection is successfully disconnected
 */
export function ConnectionCard({ connection, onDisconnected }: ConnectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [repositories, setRepositories] = useState<RepositoryWithWorkspaces[]>([])
  const [isRefreshing, startRefreshing] = useTransition()
  
  // Disconnect flow state
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)
  const [githubSettingsUrl, setGithubSettingsUrl] = useState<string>()
  const [installationId, setInstallationId] = useState<string>()
  const [affectedWorkspaces, setAffectedWorkspaces] = useState(0)
  const [isPolling, setIsPolling] = useState(false)
  const [pollingTimeout, setPollingTimeout] = useState(false)
  const [isManualCleanupLoading, setIsManualCleanupLoading] = useState(false)
  const pollingIntervalRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const pollingAttemptsRef = useRef<number>(0)
  const githubPopupRef = useRef<Window | null>(null)

  // Load connection details when expanding
  const handleExpand = async () => {
    if (!isExpanded) {
      setIsExpanded(true)
      setIsLoadingDetails(true)

      try {
        const result = await getConnectionWithRepositoriesAndWorkspacesAction(connection.id)
        
        if (result.success) {
          setRepositories(result.data.repositories)
        } else {
          toast.error('Failed to load repositories', {
            description: result.error,
          })
        }
      } catch (error) {
        console.error('RAJA: Error loading connection details:', error)
        toast.error('Failed to load repositories', {
          description: 'An unexpected error occurred',
        })
      } finally {
        setIsLoadingDetails(false)
      }
    } else {
      setIsExpanded(false)
    }
  }

  // Refresh repositories from GitHub
  const handleRefresh = () => {
    startRefreshing(async () => {
      try {
        const result = await listRepositoriesForConnectionAction(connection.id, true)
        
        if (result.success) {
          // Reload connection details to get updated workspace associations
          const detailsResult = await getConnectionWithRepositoriesAndWorkspacesAction(connection.id)
          
          if (detailsResult.success) {
            setRepositories(detailsResult.data.repositories)
            toast.success('Repositories refreshed', {
              description: `Updated ${result.data.length} repositories from GitHub`,
            })
          }
        } else {
          toast.error('Failed to refresh repositories', {
            description: result.error,
          })
        }
      } catch (error) {
        console.error('RAJA: Error refreshing repositories:', error)
        toast.error('Failed to refresh repositories', {
          description: 'An unexpected error occurred',
        })
      }
    })
  }

  // Cleanup polling interval and popup reference on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
      // Clean up popup reference (but don't force close it)
      githubPopupRef.current = null
    }
  }, [])

  // Initiate disconnect flow
  const handleDisconnect = async () => {
    try {
      const response = await fetch('/api/github/disconnect/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionId: connection.id }),
      })

      if (!response.ok) {
        const error = await response.json()
        toast.error('Failed to initiate disconnect', {
          description: error.error || 'An error occurred',
        })
        return
      }

      const data = await response.json()
      
      setGithubSettingsUrl(data.githubSettingsUrl)
      setInstallationId(data.installationId)
      setAffectedWorkspaces(data.affectedWorkspaces)
      setShowDisconnectDialog(true)
      
      console.log('RAJA: Disconnect initiated', {
        connectionId: connection.id,
        installationId: data.installationId,
      })
    } catch (error) {
      console.error('RAJA: Error initiating disconnect:', error)
      toast.error('Failed to initiate disconnect', {
        description: 'An unexpected error occurred',
      })
    }
  }

  // Open GitHub settings and start polling
  const handleOpenGitHubSettings = () => {
    if (githubSettingsUrl) {
      // Open GitHub settings in popup window (same as GitHub app installation)
      const newWindow = window.open(githubSettingsUrl, '_blank', 'width=800,height=800')
      
      if (!newWindow) {
        // Popup was blocked, fallback to same window
        window.location.href = githubSettingsUrl
      } else {
        // Store reference to popup for auto-close on success
        githubPopupRef.current = newWindow
      }
      
      // Start status polling
      startStatusPolling()
    }
  }

  // Status polling (every 5 seconds, max 2 minutes = 24 attempts)
  const startStatusPolling = () => {
    if (!installationId) return

    setIsPolling(true)
    pollingAttemptsRef.current = 0

    pollingIntervalRef.current = setInterval(async () => {
      pollingAttemptsRef.current += 1

      try {
        const response = await fetch(
          `/api/github/disconnect/status/${installationId}`,
          { method: 'GET' }
        )

        // 404 = connection successfully deleted
        if (response.status === 404) {
          clearInterval(pollingIntervalRef.current)
          setIsPolling(false)
          
          // Close the GitHub popup window if it's still open
          if (githubPopupRef.current && !githubPopupRef.current.closed) {
            try {
              githubPopupRef.current.close()
              console.log('RAJA: Closed GitHub popup window')
            } catch (error) {
              console.error('RAJA: Error closing popup:', error)
            }
          }
          githubPopupRef.current = null
          
          toast.success('GitHub connection disconnected', {
            description: 'All data has been removed successfully',
          })
          
          setShowDisconnectDialog(false)
          
          // Notify parent to refresh
          if (onDisconnected) {
            onDisconnected()
          }
          
          console.log('RAJA: Disconnect completed via webhook', {
            installationId,
            attempts: pollingAttemptsRef.current,
          })
          
          return
        }

        // Check timeout (24 attempts * 5 seconds = 2 minutes)
        if (pollingAttemptsRef.current >= 24) {
          clearInterval(pollingIntervalRef.current)
          setIsPolling(false)
          setPollingTimeout(true)
          
          // Don't force close popup on timeout - user might still be on GitHub
          githubPopupRef.current = null
          
          console.log('RAJA: Disconnect polling timeout', {
            installationId,
            attempts: pollingAttemptsRef.current,
          })
        }
      } catch (error) {
        console.error('RAJA: Error polling disconnect status:', error)
      }
    }, 5000) // Poll every 5 seconds
  }

  // Manual cleanup fallback
  const handleManualCleanup = async () => {
    setIsManualCleanupLoading(true)

    try {
      const response = await fetch('/api/github/disconnect/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionId: connection.id }),
      })

      if (!response.ok) {
        const error = await response.json()
        toast.error('Failed to complete cleanup', {
          description: error.error || 'An error occurred',
        })
        return
      }

      const data = await response.json()
      
      // Close the GitHub popup window if it's still open
      if (githubPopupRef.current && !githubPopupRef.current.closed) {
        try {
          githubPopupRef.current.close()
          console.log('RAJA: Closed GitHub popup window after manual cleanup')
        } catch (error) {
          console.error('RAJA: Error closing popup:', error)
        }
      }
      githubPopupRef.current = null
      
      toast.success('Connection deleted', {
        description: `Removed ${data.deletedRecords.repositories} repositories and ${data.deletedRecords.workspaceSettings} workspace associations`,
      })
      
      setShowDisconnectDialog(false)
      
      // Notify parent to refresh
      if (onDisconnected) {
        onDisconnected()
      }
      
      console.log('RAJA: Manual cleanup completed', {
        connectionId: connection.id,
        deletedRecords: data.deletedRecords,
      })
    } catch (error) {
      console.error('RAJA: Error during manual cleanup:', error)
      toast.error('Failed to complete cleanup', {
        description: 'An unexpected error occurred',
      })
    } finally {
      setIsManualCleanupLoading(false)
    }
  }

  // Status configuration (simplified - no longer using isActive since we use hard delete)
  const getStatusConfig = () => {
    // Check if installation is potentially revoked
    if (!connection.githubInstallationId) {
      return {
        icon: AlertCircle,
        label: 'Reinstall Required',
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        variant: 'outline' as const,
      }
    }

    return {
      icon: CheckCircle,
      label: 'Connected',
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      variant: 'default' as const,
    }
  }

  const statusConfig = getStatusConfig()
  const StatusIcon = statusConfig.icon

  return (
    <>
      <Card className="overflow-hidden hover:shadow-md transition-shadow">
        <CardHeader className="pb-4">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-4">
            {/* Left: Icon and Info */}
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
                <Github className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold truncate">{connection.displayName}</h3>
                  <Badge variant={statusConfig.variant} className="text-xs flex items-center gap-1">
                    <StatusIcon className={`h-3 w-3 ${statusConfig.color}`} />
                    {statusConfig.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Github className="h-3 w-3" />
                    {connection.provider}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(connection.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Repository Count Badge */}
            <Badge variant="outline" className="flex-shrink-0">
              {connection.repositoryCount || 0} {connection.repositoryCount === 1 ? 'repo' : 'repos'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {/* Actions Row */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExpand}
              className="flex items-center gap-2"
              disabled={isLoadingDetails}
            >
              {isLoadingDetails ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  {isExpanded ? 'Hide' : 'Show'} Details
                </>
              )}
            </Button>

            <Button
              variant="destructive"
              size="sm"
              onClick={handleDisconnect}
            >
              Disconnect
            </Button>
          </div>

          {/* Expanded Details */}
          {isExpanded && !isLoadingDetails && (
            <div className="mt-4 pt-4 border-t">
              <ConnectionDetails
                repositories={repositories}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disconnect Confirmation Dialog */}
      <DisconnectConnectionDialog
        open={showDisconnectDialog}
        onOpenChange={setShowDisconnectDialog}
        connectionName={connection.displayName}
        affectedWorkspaces={affectedWorkspaces}
        githubSettingsUrl={githubSettingsUrl}
        isPolling={isPolling}
        pollingTimeout={pollingTimeout}
        onOpenGitHubSettings={handleOpenGitHubSettings}
        onManualCleanup={handleManualCleanup}
        isManualCleanupLoading={isManualCleanupLoading}
      />
    </>
  )
}

