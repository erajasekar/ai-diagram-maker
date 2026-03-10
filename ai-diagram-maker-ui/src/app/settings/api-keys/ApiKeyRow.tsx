'use client'

import { Trash2, ShieldOff, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatApiKeyDate } from './format'
import { API_KEYS_COPY } from './constants'
import type { ApiKeyRowProps } from './types'

export function ApiKeyRow({ keyRecord, onRevoke, onActivate, onDelete }: ApiKeyRowProps) {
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
        {keyRecord.isActive ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground hover:bg-muted"
            onClick={() => onRevoke(keyRecord)}
            title={API_KEYS_COPY.deactivateButtonTitle}
          >
            <ShieldOff className="w-4 h-4" />
            <span className="sr-only">{API_KEYS_COPY.deactivateSr}</span>
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground hover:bg-muted"
            onClick={() => onActivate(keyRecord)}
            title={API_KEYS_COPY.activateButtonTitle}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="sr-only">{API_KEYS_COPY.activateSr}</span>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(keyRecord)}
          title={API_KEYS_COPY.deleteButtonTitle}
        >
          <Trash2 className="w-4 h-4" />
          <span className="sr-only">{API_KEYS_COPY.deleteSr}</span>
        </Button>
      </div>
    </div>
  )
}
