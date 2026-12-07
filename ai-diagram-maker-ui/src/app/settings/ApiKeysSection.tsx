'use client'

import { Key, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApiKeys } from './api-keys/useApiKeys'
import { ApiKeysList } from './api-keys/ApiKeysList'
import { CreateApiKeyDialog } from './api-keys/CreateApiKeyDialog'
import { NewApiKeyDialog } from './api-keys/NewApiKeyDialog'
import { ApiKeyConfirmationDialogs } from './api-keys/ApiKeyConfirmationDialogs'
import { API_KEYS_COPY } from './api-keys/constants'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { isSunsetModeEnabled, SUNSET_COPY } from '@/lib/sunset'

export function ApiKeysSection() {
  const api = useApiKeys()
  const createDisabled = isSunsetModeEnabled()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Key className="w-5 h-5 text-primary" />
          {API_KEYS_COPY.sectionTitle}
        </h2>
        <Button onClick={api.openCreateDialog} disabled={createDisabled} className="gap-2">
          <Plus className="w-4 h-4" />
          {API_KEYS_COPY.createButton}
        </Button>
      </div>

      {createDisabled && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900">
          <AlertDescription className="text-amber-900/90">
            {SUNSET_COPY.apiKeyCreationClosed} Existing keys keep working until then.
          </AlertDescription>
        </Alert>
      )}

      <ApiKeysList
        keys={api.keys}
        isLoading={api.isLoading}
        error={api.error}
        onRetry={api.retry}
        onCreateClick={api.openCreateDialog}
        createDisabled={createDisabled}
        onRevoke={api.openRevokeDialog}
        onActivate={api.openActivateDialog}
        onDelete={api.openDeleteDialog}
      />

      <CreateApiKeyDialog
        open={api.createDialogOpen}
        onOpenChange={api.setCreateDialogOpen}
        name={api.createName}
        onNameChange={api.setCreateName}
        onSubmit={api.handleCreateSubmit}
        isCreating={api.isCreating}
      />

      <NewApiKeyDialog
        open={api.newKeyDialogOpen}
        onOpenChange={api.setNewKeyDialogOpen}
        keyValue={api.newKeyValue}
        keyName={api.newKeyName}
        onCopy={api.handleCopyNewKey}
        onClose={api.handleCloseNewKeyDialog}
        copied={api.keyCopied}
      />

      <ApiKeyConfirmationDialogs
        deleteKeyId={api.deleteKeyId}
        deleteKeyName={api.deleteKeyName}
        onDeleteOpenChange={api.handleDeleteDialogOpenChange}
        onDeleteConfirm={api.handleDeleteConfirm}
        isDeleting={api.isDeleting}
        revokeKeyId={api.revokeKeyId}
        revokeKeyName={api.revokeKeyName}
        onRevokeOpenChange={api.handleRevokeDialogOpenChange}
        onRevokeConfirm={api.handleRevokeConfirm}
        isRevoking={api.isRevoking}
        activateKeyId={api.activateKeyId}
        activateKeyName={api.activateKeyName}
        onActivateOpenChange={api.handleActivateDialogOpenChange}
        onActivateConfirm={api.handleActivateConfirm}
        isActivating={api.isActivating}
      />
    </div>
  )
}
