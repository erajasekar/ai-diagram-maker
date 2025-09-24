/**
 * Server-side Credit Sync Service
 * 
 * For use in server-side code (API routes, webhooks, etc.)
 * Does not depend on client-side libraries like SWR.
 */

/**
 * Server-side credit cache management
 * For use in server-side code (API routes, webhooks, etc.)
 */
export class ServerCreditSyncService {
  
  /**
   * Log credit changes from server-side and store invalidation flag
   * This helps with debugging and signals that client caches should be refreshed
   */
  static logCreditUpdate(userId: string, reason: string): void {
    try {
      console.log(`💳 Credit balance updated for user ${userId}: ${reason}`);
      console.log('ℹ️ Clients should revalidate credit caches on next interaction');
      
      // Store a timestamp that can be checked by client-side code
      // This is a simple approach - in production you might use Redis or similar
      this.setCreditUpdateTimestamp(userId);
    } catch (error) {
      console.error('❌ Error logging credit update:', error);
    }
  }

  /**
   * Set a timestamp indicating when credits were last updated
   * Can be used by client-side code to determine if cache is stale
   */
  private static creditUpdateTimestamps = new Map<string, number>();
  
  static setCreditUpdateTimestamp(userId: string): void {
    this.creditUpdateTimestamps.set(userId, Date.now());
  }
  
  /**
   * Get the last credit update timestamp for a user
   * Returns 0 if no update timestamp found
   */
  static getLastCreditUpdateTimestamp(userId: string): number {
    return this.creditUpdateTimestamps.get(userId) || 0;
  }
  
  /**
   * Clear the credit update timestamp for a user
   * Call this after client-side cache has been refreshed
   */
  static clearCreditUpdateTimestamp(userId: string): void {
    this.creditUpdateTimestamps.delete(userId);
  }
}
