import { prisma } from './db'
import crypto from 'crypto'

/**
 * Generates a secure random API key with the format: ak_live_[random-string]
 */
function generateApiKey(): string {
  const randomBytes = crypto.randomBytes(32)
  const randomString = randomBytes.toString('base64url')
  return `ak_live_${randomString}`
}

/**
 * Creates a SHA-256 hash of an API key for secure storage
 */
function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex')
}

/**
 * Creates a new API key for a user
 * @returns The plain text API key (only shown once) and the database record
 */
export async function createApiKey(
  userId: string,
  name: string,
  expiresAt?: Date
) {
  const apiKey = generateApiKey()
  const keyHash = hashApiKey(apiKey)

  const dbRecord = await prisma.apiKey.create({
    data: {
      userId,
      name,
      keyHash,
      expiresAt,
      isActive: true,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
    },
  })

  return {
    apiKey, // Return plain text key (only time it's visible)
    record: dbRecord,
  }
}

/**
 * Validates an API key and returns the associated user ID
 * Also updates the lastUsedAt timestamp
 */
export async function validateApiKey(apiKey: string): Promise<string | null> {
  const keyHash = hashApiKey(apiKey)

  const apiKeyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: {
      user: {
        select: {
          id: true,
        },
      },
    },
  })

  if (!apiKeyRecord) {
    return null
  }

  // Check if key is active
  if (!apiKeyRecord.isActive) {
    return null
  }

  // Check if key is expired
  if (apiKeyRecord.expiresAt && apiKeyRecord.expiresAt < new Date()) {
    return null
  }

  // Update last used timestamp (fire and forget to avoid blocking)
  prisma.apiKey
    .update({
      where: { id: apiKeyRecord.id },
      data: { lastUsedAt: new Date() },
    })
    .catch((err) => console.error('Failed to update API key lastUsedAt:', err))

  return apiKeyRecord.user.id
}

/**
 * Revokes (deactivates) an API key
 */
export async function revokeApiKey(apiKeyId: string, userId: string) {
  return await prisma.apiKey.updateMany({
    where: {
      id: apiKeyId,
      userId, // Ensure user owns the key
    },
    data: {
      isActive: false,
    },
  })
}

/**
 * Lists all API keys for a user
 */
export async function listApiKeys(userId: string) {
  return await prisma.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      lastUsedAt: true,
      expiresAt: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      // Never return keyHash to clients
    },
  })
}

/**
 * Deletes an API key permanently
 */
export async function deleteApiKey(apiKeyId: string, userId: string) {
  return await prisma.apiKey.deleteMany({
    where: {
      id: apiKeyId,
      userId, // Ensure user owns the key
    },
  })
}

/**
 * Gets a single API key by ID (without the hash)
 */
export async function getApiKeyById(apiKeyId: string, userId: string) {
  return await prisma.apiKey.findFirst({
    where: {
      id: apiKeyId,
      userId, // Ensure user owns the key
    },
    select: {
      id: true,
      name: true,
      lastUsedAt: true,
      expiresAt: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

