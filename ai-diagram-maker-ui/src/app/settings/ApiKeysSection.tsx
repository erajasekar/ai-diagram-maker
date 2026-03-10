'use client'

import { Key, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import { useApiKeys } from './api-keys/useApiKeys'
import { ApiKeysList } from './api-keys/ApiKeysList'
import { CreateApiKeyDialog } from './api-keys/CreateApiKeyDialog'
import { NewApiKeyDialog } from './api-keys/NewApiKeyDialog'

export function ApiKeysSection() {
  const api = useApiKeys()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Key className="w-5 h-5 text-primary" />
          API Keys
        </h2>
        <Button onClick={api.openCreateDialog} className="gap-2">
          <Plus className="w-4 h-4" />
          Create API key
        </Button>
      </div>

      <ApiKeysList
        keys={api.keys}
        isLoading={api.isLoading}
        error={api.error}
        onRetry={api.retry}
        onCreateClick={api.openCreateDialog}
        onRevoke={api.openRevokeDialog}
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

      <ConfirmationDialog
        open={!!api.deleteKeyId}
        onOpenChange={api.handleDeleteDialogOpenChange}
        title="Delete API key"
        description={`Permanently delete the API key "${api.deleteKeyName}"? This cannot be undone. Any applications using this key will stop working.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        isLoading={api.isDeleting}
        onConfirm={api.handleDeleteConfirm}
        onCancel={() => api.handleDeleteDialogOpenChange(false)}
      />

      <ConfirmationDialog
        open={!!api.revokeKeyId}
        onOpenChange={api.handleRevokeDialogOpenChange}
        title="Deactivate API key"
        description={`Deactivate the API key "${api.revokeKeyName}"? It will no longer work for authentication. You can still delete it later.`}
        confirmText="Deactivate"
        cancelText="Cancel"
        variant="default"
        isLoading={api.isRevoking}
        onConfirm={api.handleRevokeConfirm}
        onCancel={() => api.handleRevokeDialogOpenChange(false)}
      />
    </div>
  )
}
