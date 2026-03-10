'use client'

import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import { API_KEYS_COPY } from './constants'
import type { ApiKeyConfirmationDialogsProps } from './types'

export function ApiKeyConfirmationDialogs({
  deleteKeyId,
  deleteKeyName,
  onDeleteOpenChange,
  onDeleteConfirm,
  isDeleting,
  revokeKeyId,
  revokeKeyName,
  onRevokeOpenChange,
  onRevokeConfirm,
  isRevoking,
  activateKeyId,
  activateKeyName,
  onActivateOpenChange,
  onActivateConfirm,
  isActivating,
}: ApiKeyConfirmationDialogsProps) {
  return (
    <>
      <ConfirmationDialog
        open={!!deleteKeyId}
        onOpenChange={onDeleteOpenChange}
        title={API_KEYS_COPY.deleteDialogTitle}
        description={API_KEYS_COPY.deleteDialogDescription(deleteKeyName)}
        confirmText={API_KEYS_COPY.deleteConfirmText}
        cancelText={API_KEYS_COPY.cancelText}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={onDeleteConfirm}
        onCancel={() => onDeleteOpenChange(false)}
      />
      <ConfirmationDialog
        open={!!revokeKeyId}
        onOpenChange={onRevokeOpenChange}
        title={API_KEYS_COPY.revokeDialogTitle}
        description={API_KEYS_COPY.revokeDialogDescription(revokeKeyName)}
        confirmText={API_KEYS_COPY.revokeConfirmText}
        cancelText={API_KEYS_COPY.cancelText}
        variant="default"
        isLoading={isRevoking}
        onConfirm={onRevokeConfirm}
        onCancel={() => onRevokeOpenChange(false)}
      />
      <ConfirmationDialog
        key={activateKeyId ?? 'activate-closed'}
        open={!!activateKeyId}
        onOpenChange={onActivateOpenChange}
        title={API_KEYS_COPY.activateDialogTitle}
        description={API_KEYS_COPY.activateDialogDescription(activateKeyName)}
        confirmText={API_KEYS_COPY.activateConfirmText}
        cancelText={API_KEYS_COPY.cancelText}
        variant="default"
        isLoading={isActivating}
        onConfirm={onActivateConfirm}
        onCancel={() => onActivateOpenChange(false)}
      />
    </>
  )
}
