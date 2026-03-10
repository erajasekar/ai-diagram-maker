import { prismaClient } from './db'
import crypto from 'crypto'

/**
 * Generates a secure random API key with the format: adm_[random-string]
 */
function generateApiKey(): string {
  const randomBytes = crypto.randomBytes(32)
  const randomString = randomBytes.toString('base64url')
  return `adm_${randomString}`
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

  const dbRecord = await prismaClient.apiKey.create({
    data: {
      userId,
      name,
      keyHash: apiKey, // Store raw API key in keyHash field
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
 * Validates an API key and returns the associated user ID.
 * Returns null if the key is not found, inactive, or expired.
 * Also updates the lastUsedAt timestamp on success.
 */
export async function validateApiKey(apiKey: string): Promise<string | null> {
  const apiKeyRecord = await prismaClient.apiKey.findUnique({
    where: { keyHash: apiKey }, // Direct comparison with raw API key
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
  prismaClient.apiKey
    .update({
      where: { id: apiKeyRecord.id },
      data: { lastUsedAt: new Date() },
    })
    .catch((err: unknown) => console.error('Failed to update API key lastUsedAt:', err))

  return apiKeyRecord.user.id
}

/**
 * Revokes (deactivates) an API key
 */
export async function revokeApiKey(apiKeyId: string, userId: string) {
  return await prismaClient.apiKey.updateMany({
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
 * Activates (reactivates) an API key so it can be used for authentication again.
 */
export async function activateApiKey(apiKeyId: string, userId: string) {
  return await prismaClient.apiKey.updateMany({
    where: {
      id: apiKeyId,
      userId,
    },
    data: {
      isActive: true,
    },
  })
}

/**
 * Lists all API keys for a user
 */
export async function listApiKeys(userId: string) {
  return await prismaClient.apiKey.findMany({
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
  return await prismaClient.apiKey.deleteMany({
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
  return await prismaClient.apiKey.findFirst({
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

/**
 * Creates an API key for a user by email address
 * Sets expiration to 5 years from now
 * @param email - User's email address
 * @param name - User-friendly name for the API key
 * @returns The plain text API key and the database record
 */
export async function createApiKeyByEmail(
  email: string,
  name: string
) {
  // Find user by email (case-insensitive)
  // Normalize email to lowercase for case-insensitive comparison
  const normalizedEmail = email.toLowerCase()
  
  const user = await prismaClient.users.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, email: true },
  })

  if (!user) {
    throw new Error(`User with email ${email} not found`)
  }

  // Set expiration to 5 years from now
  const expiresAt = new Date()
  expiresAt.setFullYear(expiresAt.getFullYear() + 5)

  // Create the API key
  return await createApiKey(user.id, name, expiresAt)
}

