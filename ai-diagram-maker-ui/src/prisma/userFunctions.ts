import { prismaClient } from './db'
import type { Users } from '@prisma/client'
import { setupNewUserSubscription } from './subscriptionFunctions'

interface UserMetadata {
  full_name?: string
  name?: string
  user_name?: string
  preferred_username?: string
  avatar_url?: string
  picture?: string
  [key: string]: unknown
}

/** GitHub OAuth may omit public email; Prisma requires a unique non-empty email. */
function resolveUniqueAuthEmail(supabaseUser: { id: string; email?: string | null }): string {
  const trimmed = supabaseUser.email?.trim()
  if (trimmed) return trimmed.toLowerCase()
  return `${supabaseUser.id}@github-oauth.noreply.local`.toLowerCase()
}

/**
 * Find a user by ID with their plan information
 */
export async function findUserById(userId: string) {
  return await prismaClient.users.findUnique({
    where: { id: userId },
    include: {
      userPlan: {
        include: {
          plan: true
        }
      }
    }
  })
}

/**
 * Count of diagrams this user has ever persisted (workspace-owned and/or linked from
 * their conversations). Coach marks: auto-tour runs only when this count is exactly 1; manual Tips uses route (`/diagram/new`) instead.
 */
export async function getUserSavedDiagramCount(userId: string): Promise<number> {
  const [workspaceRows, conversationRows] = await Promise.all([
    prismaClient.diagram.findMany({
      where: { workspace: { userId } },
      select: { id: true },
    }),
    prismaClient.diagramConversation.findMany({
      where: { userId, diagramId: { not: null } },
      select: { diagramId: true },
    }),
  ]);
  const ids = new Set<string>();
  for (const row of workspaceRows) ids.add(row.id);
  for (const row of conversationRows) {
    if (row.diagramId) ids.add(row.diagramId);
  }
  return ids.size;
}

/**
 * Create a new user in the database
 */
export async function createUser(userData: {
  id: string
  email: string
  fullName?: string | null
  image?: string | null
  emailVerified?: Date | null
}) {
  // Normalize email to lowercase for consistency
  const normalizedUserData = {
    ...userData,
    email: userData.email.toLowerCase()
  }
  
  return await prismaClient.users.create({
    data: normalizedUserData
  })
}

/**
 * Update an existing user's profile information
 */
export async function updateUserProfile(userId: string, updates: {
  fullName?: string | null
  image?: string | null
}) {
  return await prismaClient.users.update({
    where: { id: userId },
    data: updates
  })
}

/**
 * Find or create a user during authentication callback
 * Returns the user record and a boolean indicating if it was newly created
 */
export async function findOrCreateUser(supabaseUser: {
  id: string
  email?: string | null
  user_metadata?: UserMetadata
  email_confirmed_at?: string | null
}): Promise<{ user: Users, isNewUser: boolean }> {
  const existingUser = await prismaClient.users.findUnique({
    where: { id: supabaseUser.id }
  })

  if (!existingUser) {
    // Create new user with subscription setup
    const email = resolveUniqueAuthEmail(supabaseUser)
    const displayName =
      supabaseUser.user_metadata?.full_name ||
      supabaseUser.user_metadata?.name ||
      supabaseUser.user_metadata?.user_name ||
      supabaseUser.user_metadata?.preferred_username

    const newUser = await prismaClient.users.create({
      data: {
        id: supabaseUser.id,
        email,
        fullName: displayName,
        image: supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.picture,
        emailVerified: supabaseUser.email_confirmed_at ? new Date(supabaseUser.email_confirmed_at) : null,
      }
    })

    // Setup subscription for new user
    try {
      await setupNewUserSubscription(newUser.id)
    } catch (subscriptionError) {
      console.error('Error setting up subscription for new user:', subscriptionError)
      // Continue with user creation even if subscription setup fails
    }

    return { user: newUser, isNewUser: true }
  } else {
    // Update existing user profile info
    const updatedUser = await prismaClient.users.update({
      where: { id: supabaseUser.id },
      data: {
        fullName:
          supabaseUser.user_metadata?.full_name ||
          supabaseUser.user_metadata?.name ||
          supabaseUser.user_metadata?.user_name ||
          supabaseUser.user_metadata?.preferred_username ||
          existingUser.fullName,
        image: supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.picture || existingUser.image,
      }
    })
    return { user: updatedUser, isNewUser: false }
  }
}
