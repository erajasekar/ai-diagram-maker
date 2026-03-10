/**
 * API key record returned to the client (no secret material).
 */
export interface ApiKeyRecord {
  id: string
  name: string
  lastUsedAt: Date | null
  expiresAt: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

/**
 * Result of createApiKeyAction: plain key (shown once) and the stored record.
 */
export interface CreateApiKeyActionData {
  apiKey: string
  record: ApiKeyRecord
}
