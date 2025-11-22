'use client'

import { useState, useTransition } from 'react'
import { Github, ChevronDown, ChevronUp, CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConnectionDetails } from './connection-details'
import { DisconnectConnectionDialog } from './disconnect-connection-dialog'
import {
  getConnectionWithRepositoriesAndWorkspacesAction,
  listRepositoriesForConnectionAction,
  disconnectSourceControlConnectionAction,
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
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false)
  const [isDisconnecting, startDisconnecting] = useTransition()
  const [isRefreshing, startRefreshing] = useTransition()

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

  // Handle disconnection
  const handleDisconnect = () => {
    startDisconnecting(async () => {
      try {
        const result = await disconnectSourceControlConnectionAction(connection.id)
        
        if (result.success) {
          toast.success('Connection disconnected', {
            description: `${result.data.affectedWorkspaces} ${
              result.data.affectedWorkspaces === 1 ? 'workspace' : 'workspaces'
            } affected`,
          })
          
          setShowDisconnectDialog(false)
          
          // Notify parent to refresh
          if (onDisconnected) {
            onDisconnected()
          }
        } else {
          toast.error('Failed to disconnect', {
            description: result.error,
          })
        }
      } catch (error) {
        console.error('RAJA: Error disconnecting connection:', error)
        toast.error('Failed to disconnect', {
          description: 'An unexpected error occurred',
        })
      }
    })
  }

  // Status configuration
  const getStatusConfig = () => {
    if (!connection.isActive) {
      return {
        icon: AlertCircle,
        label: 'Disconnected',
        color: 'text-muted-foreground',
        bgColor: 'bg-muted',
        variant: 'secondary' as const,
      }
    }

    // Check if installation is potentially revoked (could add more checks here)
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
              onClick={() => setShowDisconnectDialog(true)}
              disabled={!connection.isActive}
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
        onConfirm={handleDisconnect}
        isLoading={isDisconnecting}
        connectionName={connection.displayName}
        affectedWorkspacesCount={connection.repositoryCount || 0}
      />
    </>
  )
}

