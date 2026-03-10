'use client'

import { Trash2, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { ApiKeyRecord } from '@/app/actions/api-key-actions'
import { formatApiKeyDate } from './format'

interface ApiKeyRowProps {
  keyRecord: ApiKeyRecord
  onRevoke: (key: ApiKeyRecord) => void
  onDelete: (key: ApiKeyRecord) => void
}

export function ApiKeyRow({ keyRecord, onRevoke, onDelete }: ApiKeyRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:gap-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium truncate">{keyRecord.name}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Created {formatApiKeyDate(keyRecord.createdAt)}
          {keyRecord.lastUsedAt &&
            ` · Last used ${formatApiKeyDate(keyRecord.lastUsedAt)}`}
        </p>
      </div>
      <Badge variant={keyRecord.isActive ? 'default' : 'secondary'}>
        {keyRecord.isActive ? 'Active' : 'Inactive'}
      </Badge>
      <div className="flex items-center gap-1">
        {keyRecord.isActive && (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground hover:bg-muted"
            onClick={() => onRevoke(keyRecord)}
            title="Deactivate API key"
          >
            <ShieldOff className="w-4 h-4" />
            <span className="sr-only">Deactivate</span>
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(keyRecord)}
          title="Delete API key"
        >
          <Trash2 className="w-4 h-4" />
          <span className="sr-only">Delete</span>
        </Button>
      </div>
    </div>
  )
}
