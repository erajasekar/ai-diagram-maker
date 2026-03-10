'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { revalidatePath } from 'next/cache'
import { createApiKey, listApiKeys, deleteApiKey, revokeApiKey } from '@/prisma/apiKeyFunctions'
import type { ActionResult } from '@/types/source-control'

export type ApiKeyRecord = {
  id: string
  name: string
  lastUsedAt: Date | null
  expiresAt: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

/**
 * List all API keys for the current user.
 */
export async function listApiKeysAction(): Promise<ActionResult<ApiKeyRecord[]>> {
  try {
    const userId = await getUserId()
    const keys = await listApiKeys(userId)
    return { success: true, data: keys }
  } catch {
    return { success: false, error: 'Failed to load API keys' }
  }
}

/**
 * Create a new API key. The plain key is returned only once; do not persist it.
 * No expiration (expiresAt is null).
 */
export async function createApiKeyAction(
  name: string
): Promise<ActionResult<{ apiKey: string; record: ApiKeyRecord }>> {
  try {
    const userId = await getUserId()
    const trimmed = name?.trim()
    if (!trimmed) {
      return { success: false, error: 'Name is required' }
    }
    const { apiKey, record } = await createApiKey(userId, trimmed, undefined)
    const recordForClient: ApiKeyRecord = {
      id: record.id,
      name: record.name,
      lastUsedAt: record.lastUsedAt,
      expiresAt: record.expiresAt,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
    return {
      success: true,
      data: { apiKey, record: recordForClient },
    }
  } catch {
    return { success: false, error: 'Failed to create API key' }
  }
}

/**
 * Permanently delete an API key. Only the owner can delete.
 */
export async function deleteApiKeyAction(
  apiKeyId: string
): Promise<ActionResult<void>> {
  try {
    const userId = await getUserId()
    await deleteApiKey(apiKeyId, userId)
    revalidatePath('/settings')
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: 'Failed to delete API key' }
  }
}

/**
 * Revoke (deactivate) an API key. The key can no longer be used for authentication.
 */
export async function revokeApiKeyAction(
  apiKeyId: string
): Promise<ActionResult<void>> {
  try {
    const userId = await getUserId()
    await revokeApiKey(apiKeyId, userId)
    revalidatePath('/settings')
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: 'Failed to deactivate API key' }
  }
}
