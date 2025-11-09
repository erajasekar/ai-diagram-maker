'use client'

import React, { useState, useEffect, useTransition } from 'react'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert } from '@/components/ui/alert'
import { GitBranch } from 'lucide-react'
import { listBranchesForRepositoryAction } from '@/app/actions/source-control-actions'
import type { Branch } from '@/types/source-control'

export interface BranchSelectorProps {
  /**
   * Repository ID to list branches for
   */
  repositoryId?: string
  /**
   * Default branch name (will be preselected)
   */
  defaultBranch?: string
  /**
   * Currently selected branch name
   */
  value?: string
  /**
   * Callback when branch selection changes
   */
  onChange: (branchName: string, branch: Branch) => void
  /**
   * Whether the selector is disabled
   */
  disabled?: boolean
  /**
   * Optional label for the selector
   */
  label?: string
  /**
   * Optional error message
   */
  error?: string
}

/**
 * BranchSelector Component
 * 
 * Allows users to select a branch from a repository for code fetching.
 * Automatically preselects the default branch but allows users to change it.
 * Branch selection is per-request, not stored in workspace settings.
 * 
 * @example
 * ```tsx
 * const [selectedBranch, setSelectedBranch] = useState<string>()
 * 
 * <BranchSelector
 *   repositoryId={repositoryId}
 *   defaultBranch="main"
 *   value={selectedBranch}
 *   onChange={(branchName, branch) => setSelectedBranch(branchName)}
 *   label="Select Branch"
 * />
 * ```
 */
export function BranchSelector({
  repositoryId,
  defaultBranch,
  value,
  onChange,
  disabled = false,
  label = 'Branch',
  error,
}: BranchSelectorProps) {
  const [isPending, startTransition] = useTransition()
  const [branches, setBranches] = useState<Branch[]>([])
  const [loadError, setLoadError] = useState<string | undefined>(undefined)

  // Load branches when repository changes
  useEffect(() => {
    if (repositoryId) {
      loadBranches(repositoryId)
    } else {
      setBranches([])
      setLoadError(undefined)
    }
  }, [repositoryId])

  // Auto-select default branch when branches are loaded
  useEffect(() => {
    if (branches.length > 0 && !value && defaultBranch) {
      const defaultBranchObj = branches.find(b => b.name === defaultBranch)
      if (defaultBranchObj) {
        onChange(defaultBranch, defaultBranchObj)
      }
    }
  }, [branches, defaultBranch, value, onChange])

  const loadBranches = async (repoId: string) => {
    startTransition(async () => {
      try {
        console.log('[RAJA] Loading branches for repository:', repoId)
        
        const result = await listBranchesForRepositoryAction(repoId)

        if (result.success) {
          setBranches(result.data)
          setLoadError(undefined)
          console.log('[RAJA] Loaded', result.data.length, 'branches')
        } else {
          setLoadError(result.error || 'Failed to load branches')
          setBranches([])
        }
      } catch (err) {
        console.error('[RAJA] Error loading branches:', err)
        setLoadError('Failed to load branches')
        setBranches([])
      }
    })
  }

  const handleBranchChange = (branchName: string) => {
    const branch = branches.find(b => b.name === branchName)
    if (branch) {
      onChange(branchName, branch)
    }
  }

  const displayError = error || loadError

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <GitBranch className="size-4 text-muted-foreground" />
        <Label htmlFor="branch-select">{label}</Label>
      </div>

      <Select
        value={value}
        onValueChange={handleBranchChange}
        disabled={disabled || isPending || !repositoryId || branches.length === 0}
      >
        <SelectTrigger id="branch-select">
          <SelectValue placeholder={
            !repositoryId
              ? 'Select repository first'
              : branches.length === 0
                ? 'No branches available'
                : defaultBranch 
                  ? `Default: ${defaultBranch}`
                  : 'Select branch'
          } />
        </SelectTrigger>
        <SelectContent>
          {branches.map((branch) => (
            <SelectItem key={branch.name} value={branch.name}>
              <div className="flex items-center gap-2">
                <span>{branch.name}</span>
                {branch.name === defaultBranch && (
                  <span className="text-xs text-muted-foreground">(default)</span>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {displayError && (
        <Alert variant="destructive" className="text-sm py-2">
          {displayError}
        </Alert>
      )}

      {branches.length > 0 && !displayError && (
        <p className="text-xs text-muted-foreground">
          {branches.length} {branches.length === 1 ? 'branch' : 'branches'} available
          {defaultBranch && value === defaultBranch && ' • Using default branch'}
        </p>
      )}

      {/* Helper text about branch selection */}
      {branches.length > 0 && !displayError && (
        <div className="border-t pt-2 mt-2">
          <p className="text-xs text-muted-foreground">
            Branch is selected per diagram generation. It is not stored in workspace settings.
          </p>
        </div>
      )}
    </div>
  )
}

