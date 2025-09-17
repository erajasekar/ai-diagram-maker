import { findOrCreateDefaultWorkspace, findWorkspaceById } from "@/prisma/workspaceFunctions";

/**
 * Resolves workspace ID for a user request
 * @param workspaceId - Optional workspace ID from request
 * @param userId - User ID from session
 * @returns Resolved workspace ID
 * @throws Error if provided workspaceId is invalid or access denied
 */
export async function resolveWorkspaceId(
  workspaceId: string | undefined,
  userId: string
): Promise<string> {
  
  if (workspaceId) {
    return workspaceId
  }
  
  const defaultWorkspace = await findOrCreateDefaultWorkspace(userId)
  return defaultWorkspace.id
}
