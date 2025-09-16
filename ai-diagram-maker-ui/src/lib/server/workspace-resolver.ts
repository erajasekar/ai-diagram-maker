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
  console.log('🔥 RAJA resolveWorkspaceId - input:', { workspaceId, userId });
  let resolvedWorkspaceId: string;
  
  if (workspaceId) {
    console.log('🔥 RAJA resolveWorkspaceId - verifying provided workspaceId:', workspaceId);
    // Verify the provided workspaceId belongs to the user
    const workspace = await findWorkspaceById(workspaceId, userId);
    if (!workspace) {
      console.log('🔥 RAJA resolveWorkspaceId - workspace not found for user, throwing error');
      throw new Error(`Workspace not found or access denied: ${workspaceId}`);
    }
    console.log('🔥 RAJA resolveWorkspaceId - workspace found:', workspace.name);
    resolvedWorkspaceId = workspaceId;
  } else {
    console.log('🔥 RAJA resolveWorkspaceId - no workspaceId provided, finding/creating default');
    // Find or create default workspace for the user
    const defaultWorkspace = await findOrCreateDefaultWorkspace(userId);
    console.log('🔥 RAJA resolveWorkspaceId - default workspace:', defaultWorkspace.name, defaultWorkspace.id);
    resolvedWorkspaceId = defaultWorkspace.id;
  }
  
  console.log('🔥 RAJA resolveWorkspaceId - final resolved workspace ID:', resolvedWorkspaceId);
  return resolvedWorkspaceId;
}
