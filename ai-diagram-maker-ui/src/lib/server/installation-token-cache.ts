/**
 * Installation Token Cache
 * 
 * Provides caching for GitHub App installation access tokens using the existing cache abstraction.
 * Tokens are cached for 50 minutes (GitHub tokens expire after 1 hour, we use 50-min to be safe).
 * 
 * This prevents excessive token generation requests to GitHub API.
 * 
 * Production: Uses Redis (Vercel KV) via cache factory - works across serverless instances
 * Development: Uses memory cache via cache factory - zero setup required
 */

import { getCache } from '@/lib/cache/cache-factory';
import type { ICache } from '@/lib/cache/cache-interface';

class InstallationTokenCache {
  private cache: ICache;
  private readonly TTL_SECONDS = 50 * 60; // Cache for 50 minutes (tokens expire after 60)
  private readonly KEY_PREFIX = 'github:installation:token:'; // Redis key namespace

  constructor() {
    this.cache = getCache();
  }

  /**
   * Get cache key for installation ID
   */
  private getKey(installationId: string): string {
    return `${this.KEY_PREFIX}${installationId}`;
  }

  /**
   * Get a cached installation token
   * Returns null if not found or expired
   */
  async get(installationId: string): Promise<string | null> {
    try {
      const key = this.getKey(installationId);
      const token = await this.cache.get(key);
      
      if (!token) {
        console.log(`RAJA: [InstallationTokenCache] Cache miss for installation ${installationId}`);
        return null;
      }

      console.log(`RAJA: [InstallationTokenCache] Cache hit for installation ${installationId}`);
      return token;
    } catch (error) {
      console.error(`RAJA: [InstallationTokenCache] Error getting token for installation ${installationId}:`, error);
      return null; // Fail gracefully - generate new token on cache error
    }
  }

  /**
   * Set a cached installation token
   * Token will be cached for 50 minutes with automatic TTL expiration
   */
  async set(installationId: string, token: string): Promise<void> {
    try {
      const key = this.getKey(installationId);
      await this.cache.set(key, token, this.TTL_SECONDS);
      
      const expiresAt = new Date(Date.now() + (this.TTL_SECONDS * 1000));
      console.log(`RAJA: [InstallationTokenCache] Token cached for installation ${installationId}, expires at ${expiresAt.toISOString()}`);
    } catch (error) {
      console.error(`RAJA: [InstallationTokenCache] Error caching token for installation ${installationId}:`, error);
      // Don't throw - caching is an optimization, not critical
    }
  }

  /**
   * Clear a specific installation token from cache
   * Used when token is known to be invalid (e.g., after 401 response)
   */
  async clear(installationId: string): Promise<void> {
    try {
      const key = this.getKey(installationId);
      await this.cache.delete(key);
      console.log(`RAJA: [InstallationTokenCache] Cleared token for installation ${installationId}`);
    } catch (error) {
      console.error(`RAJA: [InstallationTokenCache] Error clearing token for installation ${installationId}:`, error);
    }
  }

  /**
   * Check if a token exists in cache
   * Useful for debugging and monitoring
   */
  async exists(installationId: string): Promise<boolean> {
    try {
      const key = this.getKey(installationId);
      return await this.cache.exists(key);
    } catch (error) {
      console.error(`RAJA: [InstallationTokenCache] Error checking token existence for installation ${installationId}:`, error);
      return false;
    }
  }
}

// Singleton instance
export const installationTokenCache = new InstallationTokenCache();

