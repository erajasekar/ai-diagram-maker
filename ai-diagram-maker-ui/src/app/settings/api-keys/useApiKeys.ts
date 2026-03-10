'use client'

import { useEffect, useState, useTransition } from 'react'
import {
  listApiKeysAction,
  createApiKeyAction,
  deleteApiKeyAction,
  revokeApiKeyAction,
  type ApiKeyRecord,
} from '@/app/actions/api-key-actions'
import { toast } from 'sonner'

export function useApiKeys() {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | undefined>()
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [isCreating, startCreating] = useTransition()
  const [newKeyDialogOpen, setNewKeyDialogOpen] = useState(false)
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null)
  const [newKeyName, setNewKeyName] = useState('')
  const [deleteKeyId, setDeleteKeyId] = useState<string | null>(null)
  const [deleteKeyName, setDeleteKeyName] = useState('')
  const [isDeleting, startDeleting] = useTransition()
  const [revokeKeyId, setRevokeKeyId] = useState<string | null>(null)
  const [revokeKeyName, setRevokeKeyName] = useState('')
  const [isRevoking, startRevoking] = useTransition()
  const [keyCopied, setKeyCopied] = useState(false)

  const loadKeys = async () => {
    try {
      setError(undefined)
      const result = await listApiKeysAction()
      if (result.success) {
        setKeys(result.data)
      } else {
        setError(result.error)
      }
    } catch {
      setError('Failed to load API keys')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadKeys()
  }, [])

  const retry = () => {
    setIsLoading(true)
    loadKeys()
  }

  const openCreateDialog = () => {
    setCreateName('')
    setCreateDialogOpen(true)
  }

  const handleCreateSubmit = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Please enter a name for the API key')
      return
    }
    startCreating(async () => {
      const result = await createApiKeyAction(trimmed)
      if (result.success) {
        setCreateDialogOpen(false)
        setCreateName('')
        setNewKeyName(result.data.record.name)
        setNewKeyValue(result.data.apiKey)
        setNewKeyDialogOpen(true)
        setKeys((prev) => [result.data.record, ...prev])
      } else {
        toast.error(result.error || 'Failed to create API key')
      }
    })
  }

  const handleCopyNewKey = () => {
    if (newKeyValue) {
      void navigator.clipboard.writeText(newKeyValue)
      setKeyCopied(true)
      setTimeout(() => setKeyCopied(false), 2000)
    }
  }

  const handleCloseNewKeyDialog = () => {
    setNewKeyValue(null)
    setNewKeyName('')
    setNewKeyDialogOpen(false)
    setKeyCopied(false)
  }

  const openDeleteDialog = (key: ApiKeyRecord) => {
    setDeleteKeyId(key.id)
    setDeleteKeyName(key.name)
  }

  const handleDeleteConfirm = () => {
    if (!deleteKeyId) return
    startDeleting(async () => {
      const result = await deleteApiKeyAction(deleteKeyId)
      if (result.success) {
        setKeys((prev) => prev.filter((k) => k.id !== deleteKeyId))
        setDeleteKeyId(null)
        setDeleteKeyName('')
      } else {
        toast.error(result.error || 'Failed to delete API key')
      }
    })
  }

  const handleDeleteDialogOpenChange = (open: boolean) => {
    if (!open) {
      setDeleteKeyId(null)
      setDeleteKeyName('')
    }
  }

  const openRevokeDialog = (key: ApiKeyRecord) => {
    setRevokeKeyId(key.id)
    setRevokeKeyName(key.name)
  }

  const handleRevokeConfirm = () => {
    if (!revokeKeyId) return
    startRevoking(async () => {
      const result = await revokeApiKeyAction(revokeKeyId)
      if (result.success) {
        setKeys((prev) =>
          prev.map((k) => (k.id === revokeKeyId ? { ...k, isActive: false } : k))
        )
        setRevokeKeyId(null)
        setRevokeKeyName('')
      } else {
        toast.error(result.error || 'Failed to deactivate API key')
      }
    })
  }

  const handleRevokeDialogOpenChange = (open: boolean) => {
    if (!open) {
      setRevokeKeyId(null)
      setRevokeKeyName('')
    }
  }

  return {
    keys,
    isLoading,
    error,
    loadKeys,
    retry,
    openCreateDialog,
    createDialogOpen,
    setCreateDialogOpen,
    createName,
    setCreateName,
    handleCreateSubmit,
    isCreating,
    newKeyDialogOpen,
    setNewKeyDialogOpen,
    newKeyValue,
    newKeyName,
    handleCopyNewKey,
    handleCloseNewKeyDialog,
    keyCopied,
    openDeleteDialog,
    deleteKeyId,
    deleteKeyName,
    handleDeleteConfirm,
    handleDeleteDialogOpenChange,
    isDeleting,
    openRevokeDialog,
    revokeKeyId,
    revokeKeyName,
    handleRevokeConfirm,
    handleRevokeDialogOpenChange,
    isRevoking,
  }
}
