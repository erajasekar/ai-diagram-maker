/**
 * Credit Sync Service
 * 
 * Optimized for minimal API calls - only updates after confirmed credit consumption.
 * Ensures UI stays in sync with server-side credit changes.
 */

import { mutate } from 'swr';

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

/**
 * Credit Sync Service
 * Handles cache invalidation when credits are consumed
 */
export class CreditSyncService {
  
  /**
   * Invalidate credit cache after credits are consumed
   * Call this after successful diagram saves or AI operations
   */
  static async invalidateCreditCache(): Promise<void> {
    try {
      // Invalidate all credit-related SWR cache keys and force revalidation
      await Promise.all([
        mutate('/api/credits/check', undefined, { revalidate: true }),
        mutate('/api/credits/details', undefined, { revalidate: true })
      ]);
    } catch (error) {
      console.error('Error invalidating credit cache:', error);
    }
  }

  /**
   * Optimistically update credit cache (optional)
   * Updates UI immediately before server confirmation
   */
  static async optimisticallyUpdateCredits(creditsUsed: number): Promise<void> {
    try {
      // Get current cache data
      const currentCheck = await mutate('/api/credits/check');
      const currentDetails = await mutate('/api/credits/details');

      if (currentDetails?.data?.remainingCredits) {
        const newRemainingCredits = Math.max(0, currentDetails.data.remainingCredits - creditsUsed);
        
        // Optimistically update cache
        await mutate('/api/credits/details', {
          ...currentDetails.data,
          remainingCredits: newRemainingCredits,
          hasCredits: newRemainingCredits > 0
        }, false); // Don't revalidate immediately

        await mutate('/api/credits/check', {
          ...currentCheck?.data,
          hasCredits: newRemainingCredits > 0
        }, false);
      }
    } catch (error) {
      console.error('Error optimistically updating credits:', error);
    }
  }

  /**
   * Force refresh credit data from server
   * Use when you want to ensure fresh data
   */
  static async refreshCreditData(): Promise<void> {
    try {
      await Promise.all([
        mutate('/api/credits/check', undefined, { revalidate: true }),
        mutate('/api/credits/details', undefined, { revalidate: true })
      ]);
    } catch (error) {
      console.error('Error refreshing credit data:', error);
    }
  }

  /**
   * Optimized method: Only sync after confirmed credit consumption
   * This is the preferred method for post-AI response updates
   */
  static async syncAfterCreditConsumption(creditsConsumed: number): Promise<void> {
    if (creditsConsumed <= 0) return; // No sync needed if no credits consumed

    try {
      console.log(`💳 Syncing UI after ${creditsConsumed} credits consumed...`);
      
      // Force fresh fetch from server - this ensures we get the latest credit balance
      await Promise.all([
        mutate('/api/credits/check', undefined, { revalidate: true }),
        mutate('/api/credits/details', undefined, { revalidate: true })
      ]);
      
      console.log('✅ Credit cache synced successfully');
    } catch (error) {
      console.error('❌ Error syncing credits after consumption:', error);
    }
  }

  /**
   * Check if we should perform a sync (debouncing logic)
   * Prevents multiple rapid syncs
   */
  private static lastSyncTime = 0;
  private static readonly SYNC_DEBOUNCE_MS = 2000; // 2 seconds

  static shouldSync(): boolean {
    const now = Date.now();
    if (now - this.lastSyncTime < this.SYNC_DEBOUNCE_MS) {
      console.log('🔄 Credit sync skipped - too recent');
      return false;
    }
    this.lastSyncTime = now;
    return true;
  }

  /**
   * Force sync credit data from server
   * Use this when you know credits have been updated externally
   * (e.g., from admin functions, credit purchases, etc.)
   */
  static async forceSyncCredits(): Promise<void> {
    try {
      console.log('💳 Force syncing credit data...');
      await this.refreshCreditData();
      console.log('✅ Credit data force synced successfully');
    } catch (error) {
      console.error('❌ Error force syncing credits:', error);
    }
  }
}
