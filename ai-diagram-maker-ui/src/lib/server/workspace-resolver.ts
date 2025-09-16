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
  let resolvedWorkspaceId: string;
  
  if (workspaceId) {
    // Verify the provided workspaceId belongs to the user
    const workspace = await findWorkspaceById(workspaceId, userId);
    if (!workspace) {
      throw new Error(`Workspace not found or access denied: ${workspaceId}`);
    }
    resolvedWorkspaceId = workspaceId;
  } else {
    // Find or create default workspace for the user
    const defaultWorkspace = await findOrCreateDefaultWorkspace(userId);
    resolvedWorkspaceId = defaultWorkspace.id;
  }
  
  console.log("Using workspace ID:", resolvedWorkspaceId);
  return resolvedWorkspaceId;
}
