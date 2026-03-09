'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { revalidatePath } from 'next/cache'
import { createApiKey, listApiKeys, deleteApiKey } from '@/prisma/apiKeyFunctions'

export type ApiKeyRecord = {
  id: string
  name: string
  lastUsedAt: Date | null
  expiresAt: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export type ListApiKeysResult =
  | { success: true; data: ApiKeyRecord[] }
  | { success: false; error?: string }

export type CreateApiKeyResult =
  | { success: true; apiKey: string; record: ApiKeyRecord }
  | { success: false; error?: string }

export type DeleteApiKeyResult =
  | { success: true }
  | { success: false; error?: string }

/** Default expiry: 5 years from now (aligned with create-api-key script) */
function defaultExpiresAt(): Date {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 5)
  return d
}

/**
 * List all API keys for the current user.
 */
export async function listApiKeysAction(): Promise<ListApiKeysResult> {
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
 */
export async function createApiKeyAction(
  name: string
): Promise<CreateApiKeyResult> {
  try {
    const userId = await getUserId()
    const trimmed = name?.trim()
    if (!trimmed) {
      return { success: false, error: 'Name is required' }
    }
    const expiresAt = defaultExpiresAt()
    const { apiKey, record } = await createApiKey(userId, trimmed, expiresAt)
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
      apiKey,
      record: recordForClient,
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
): Promise<DeleteApiKeyResult> {
  try {
    const userId = await getUserId()
    await deleteApiKey(apiKeyId, userId)
    revalidatePath('/settings')
    return { success: true }
  } catch {
    return { success: false, error: 'Failed to delete API key' }
  }
}
