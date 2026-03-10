import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { validateApiKey } from '@/prisma/apiKeyFunctions'

export type AuthSource = 'session' | 'api_key'

export interface AuthResult {
  userId: string
  source: AuthSource
}

/**
 * Unified authentication that supports both session-based (Supabase) and API key authentication.
 * Checks for API key first in the Authorization header, then falls back to session.
 * 
 * Usage in API routes:
 * ```ts
 * const auth = await getUserIdFromRequest()
 * if (!auth) {
 *   return new Response('Unauthorized', { status: 401 })
 * }
 * // Use auth.userId for database operations
 * ```
 */
export async function getUserIdFromRequest(): Promise<AuthResult | null> {
  // Check for API key in Authorization header first
  const headersList = await headers()
  const authHeader = headersList.get('authorization')

  if (authHeader) {
    // Support both "Bearer <key>" and "<key>" formats
    const apiKey = authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : authHeader

    // Validate API key
    const userId = await validateApiKey(apiKey)

    if (userId) {
      return { userId, source: 'api_key' }
    }
    // When header was present but key invalid: do NOT fall back to session (API key auth must be all-or-nothing)
    return null
  }

  // Fallback to session-based auth
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    return { userId: user.id, source: 'session' }
  } catch (error) {
    console.error('Error getting user from session:', error)
    return null
  }
}

/**
 * Requires authentication and throws an error if not authenticated.
 * Use this in API routes that must have authentication.
 */
export async function requireAuth(): Promise<AuthResult> {
  const auth = await getUserIdFromRequest()
  if (!auth) {
    throw new Error('Unauthorized')
  }
  return auth
}

/**
 * Gets just the user ID from the request (backward compatible with existing code)
 */
export async function getUserId(): Promise<string> {
  const auth = await requireAuth()
  return auth.userId
}

/**
 * Gets user information including email (works with both auth methods)
 */
export async function getUser(): Promise<{ id: string; email?: string; source: AuthSource }> {
  const auth = await requireAuth()
  
  if (auth.source === 'session') {
    // For session auth, we can get email from Supabase
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return { 
      id: auth.userId, 
      email: user?.email,
      source: auth.source 
    }
  } else {
    // For API key auth, we would need to query the database for email
    // For now, just return the user ID
    return { 
      id: auth.userId,
      source: auth.source 
    }
  }
}

