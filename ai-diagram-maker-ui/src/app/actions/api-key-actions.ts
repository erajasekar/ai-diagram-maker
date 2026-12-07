'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { revalidatePath } from 'next/cache'
import { createApiKey, listApiKeys, deleteApiKey, revokeApiKey, activateApiKey } from '@/prisma/apiKeyFunctions'
import type { ActionResult } from '@/types/source-control'
import type { ApiKeyRecord, CreateApiKeyActionData } from './api-key-types'
import { API_KEY_ACTION_ERRORS, API_KEY_SETTINGS_PATH } from './api-key-constants'
import { config } from '@/lib/config'
import { SUNSET_COPY } from '@/lib/sunset'

export type { ApiKeyRecord } from './api-key-types'

/**
 * Map Prisma API key record to client-safe ApiKeyRecord.
 */
function toApiKeyRecord(record: {
  id: string
  name: string
  lastUsedAt: Date | null
  expiresAt: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}): ApiKeyRecord {
  return {
    id: record.id,
    name: record.name,
    lastUsedAt: record.lastUsedAt,
    expiresAt: record.expiresAt,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

/**
 * List all API keys for the current user.
 */
export async function listApiKeysAction(): Promise<ActionResult<ApiKeyRecord[]>> {
  try {
    const userId = await getUserId()
    const keys = await listApiKeys(userId)
    return { success: true, data: keys.map(toApiKeyRecord) }
  } catch {
    return { success: false, error: API_KEY_ACTION_ERRORS.load }
  }
}

/**
 * Create a new API key. The plain key is returned only once; do not persist it.
 * No expiration (expiresAt is null).
 */
export async function createApiKeyAction(
  name: string
): Promise<ActionResult<CreateApiKeyActionData>> {
  if (config.sunset.enabled) {
    return { success: false, error: SUNSET_COPY.apiKeyCreationClosed }
  }
  try {
    const userId = await getUserId()
    const trimmed = name?.trim()
    if (!trimmed) {
      return { success: false, error: API_KEY_ACTION_ERRORS.nameRequired }
    }
    const { apiKey, record } = await createApiKey(userId, trimmed, undefined)
    return {
      success: true,
      data: { apiKey, record: toApiKeyRecord(record) },
    }
  } catch {
    return { success: false, error: API_KEY_ACTION_ERRORS.create }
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
    revalidatePath(API_KEY_SETTINGS_PATH)
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: API_KEY_ACTION_ERRORS.delete }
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
    revalidatePath(API_KEY_SETTINGS_PATH)
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: API_KEY_ACTION_ERRORS.deactivate }
  }
}

/**
 * Activate (reactivate) an API key. The key can be used for authentication again.
 */
export async function activateApiKeyAction(
  apiKeyId: string
): Promise<ActionResult<void>> {
  try {
    const userId = await getUserId()
    await activateApiKey(apiKeyId, userId)
    revalidatePath(API_KEY_SETTINGS_PATH)
    return { success: true, data: undefined }
  } catch {
    return { success: false, error: API_KEY_ACTION_ERRORS.activate }
  }
}
