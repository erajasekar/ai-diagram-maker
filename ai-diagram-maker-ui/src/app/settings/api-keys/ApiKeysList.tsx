'use client'

import { Key, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiKeyRow } from './ApiKeyRow'
import type { ApiKeyRecord } from '@/app/actions/api-key-actions'

interface ApiKeysListProps {
  keys: ApiKeyRecord[]
  isLoading: boolean
  error: string | undefined
  onRetry: () => void
  onCreateClick: () => void
  onRevoke: (key: ApiKeyRecord) => void
  onDelete: (key: ApiKeyRecord) => void
}

export function ApiKeysList({
  keys,
  isLoading,
  error,
  onRetry,
  onCreateClick,
  onRevoke,
  onDelete,
}: ApiKeysListProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center gap-4 py-3 border-b last:border-0"
              >
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-16 ml-auto" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          <p className="font-medium text-sm mb-1">Failed to load API keys</p>
          <p className="text-xs mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (keys.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-muted p-4">
              <Key className="w-8 h-8 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium text-foreground">No API keys yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create an API key to use with the MCP server or CLI.
              </p>
            </div>
            <Button onClick={onCreateClick} className="gap-2">
              <Plus className="w-4 h-4" />
              Create API key
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="rounded-lg border divide-y">
      {keys.map((key) => (
        <ApiKeyRow
          key={key.id}
          keyRecord={key}
          onRevoke={onRevoke}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
