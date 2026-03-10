'use client'

import { useEffect, useState, useTransition } from 'react'
import { Key, Plus, Trash2, Copy, AlertTriangle, Check, Github, ExternalLink, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import {
  listApiKeysAction,
  createApiKeyAction,
  deleteApiKeyAction,
  revokeApiKeyAction,
  type ApiKeyRecord,
} from '@/app/actions/api-key-actions'
import { toast } from 'sonner'
import Link from 'next/link'

function formatDate(d: Date | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function SettingsContent() {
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

  const handleCreateOpen = () => {
    setCreateName('')
    setCreateDialogOpen(true)
  }

  const handleCreateSubmit = () => {
    const trimmed = createName.trim()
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

  const handleDeleteClick = (key: ApiKeyRecord) => {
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

  const handleRevokeClick = (key: ApiKeyRecord) => {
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

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="border-b pb-6">
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings.
          </p>
        </div>

        {/* Integrations Section */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Github className="w-5 h-5 text-primary" />
            Integrations
          </h2>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-full bg-primary/10">
                  <Github className="w-6 h-6 text-primary" />
                </div>
              </div>
              <CardTitle className="text-lg">GitHub Connections</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Manage your connected GitHub accounts and repository access for private diagram generation
              </p>
              <Button asChild variant="secondary">
                <Link href="/settings/connections">
                  Manage Connections
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* API Keys Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              API Keys
            </h2>
            <Button onClick={handleCreateOpen} className="gap-2">
              <Plus className="w-4 h-4" />
              Create API key
            </Button>
          </div>

          {isLoading && (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4 py-3 border-b last:border-0">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-8 w-16 ml-auto" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {!isLoading && error && (
            <Alert variant="destructive">
              <AlertDescription>
                <p className="font-medium text-sm mb-1">Failed to load API keys</p>
                <p className="text-xs mb-3">{error}</p>
                <Button variant="outline" size="sm" onClick={() => { setIsLoading(true); loadKeys(); }}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!isLoading && !error && keys.length === 0 && (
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
                  <Button onClick={handleCreateOpen} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Create API key
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {!isLoading && !error && keys.length > 0 && (
            <div className="rounded-lg border divide-y">
              {keys.map((key) => (
                <div
                  key={key.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{key.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Created {formatDate(key.createdAt)}
                      {key.lastUsedAt && ` · Last used ${formatDate(key.lastUsedAt)}`}
                    </p>
                  </div>
                  <Badge variant={key.isActive ? 'default' : 'secondary'}>
                    {key.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <div className="flex items-center gap-1">
                    {key.isActive && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground hover:bg-muted"
                        onClick={() => handleRevokeClick(key)}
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
                      onClick={() => handleDeleteClick(key)}
                      title="Delete API key"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="sr-only">Delete</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create key: name dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>
              Give this key a name so you can recognize it later (e.g. &quot;MCP Server&quot;, &quot;CLI&quot;).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="api-key-name">Name</Label>
              <Input
                id="api-key-name"
                placeholder="e.g. MCP Server"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateSubmit()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} disabled={isCreating}>
              {isCreating ? 'Creating…' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New key shown once */}
      <Dialog open={newKeyDialogOpen} onOpenChange={(open) => !open && handleCloseNewKeyDialog()}>
        <DialogContent className="sm:max-w-[500px]" showCloseButton={true}>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Key className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle>API key created</DialogTitle>
                <DialogDescription>
                  Copy your key now. It won&apos;t be shown again.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {newKeyName && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{newKeyName}</span>
              </p>
            )}
            {newKeyValue && (
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={newKeyValue}
                  className="font-mono text-sm bg-muted"
                />
                <Button variant="outline" size="icon" onClick={handleCopyNewKey} title="Copy key">
                  {keyCopied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  <span className="sr-only">{keyCopied ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            )}
            <Alert className="border-amber-500/50 bg-amber-500/5">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
              <AlertDescription>
                Store this key securely. Anyone with this key can access your account. Do not share it or commit it to version control.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button onClick={handleCloseNewKeyDialog}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmationDialog
        open={!!deleteKeyId}
        onOpenChange={handleDeleteDialogOpenChange}
        title="Delete API key"
        description={`Permanently delete the API key "${deleteKeyName}"? This cannot be undone. Any applications using this key will stop working.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => handleDeleteDialogOpenChange(false)}
      />

      {/* Deactivate confirmation */}
      <ConfirmationDialog
        open={!!revokeKeyId}
        onOpenChange={handleRevokeDialogOpenChange}
        title="Deactivate API key"
        description={`Deactivate the API key "${revokeKeyName}"? It will no longer work for authentication. You can still delete it later.`}
        confirmText="Deactivate"
        cancelText="Cancel"
        variant="default"
        isLoading={isRevoking}
        onConfirm={handleRevokeConfirm}
        onCancel={() => handleRevokeDialogOpenChange(false)}
      />
    </div>
  )
}
