import type { ApiKeyRecord } from '@/app/actions/api-key-actions'

export type { ApiKeyRecord }

export interface CreateApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  onNameChange: (name: string) => void
  onSubmit: (name: string) => void
  isCreating: boolean
}

export interface NewApiKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  keyValue: string | null
  keyName: string
  onCopy: () => void
  onClose: () => void
  copied: boolean
}

export interface ApiKeysListProps {
  keys: ApiKeyRecord[]
  isLoading: boolean
  error: string | undefined
  onRetry: () => void
  onCreateClick: () => void
  /** Sunset mode: new API keys can't be created */
  createDisabled?: boolean
  onRevoke: (key: ApiKeyRecord) => void
  onActivate: (key: ApiKeyRecord) => void
  onDelete: (key: ApiKeyRecord) => void
}

export interface ApiKeyRowProps {
  keyRecord: ApiKeyRecord
  onRevoke: (key: ApiKeyRecord) => void
  onActivate: (key: ApiKeyRecord) => void
  onDelete: (key: ApiKeyRecord) => void
}

/** Props for the delete/revoke/activate confirmation dialogs used in ApiKeysSection */
export interface ApiKeyConfirmationDialogsProps {
  deleteKeyId: string | null
  deleteKeyName: string
  onDeleteOpenChange: (open: boolean) => void
  onDeleteConfirm: () => void
  isDeleting: boolean
  revokeKeyId: string | null
  revokeKeyName: string
  onRevokeOpenChange: (open: boolean) => void
  onRevokeConfirm: () => void
  isRevoking: boolean
  activateKeyId: string | null
  activateKeyName: string
  onActivateOpenChange: (open: boolean) => void
  onActivateConfirm: () => void
  isActivating: boolean
}
