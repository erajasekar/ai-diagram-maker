/**
 * In-Memory Cache Implementation
 * 
 * Local development-friendly cache that stores data in memory.
 * Data is automatically cleared when the server restarts.
 * 
 * Features:
 * - No external dependencies
 * - Simple key-value storage
 * - No TTL management needed (relies on server restarts)
 */

import { ICache } from './cache-interface';

export class MemoryCache implements ICache {
  private cache = new Map<string, string>();

  constructor() {
    console.log('✅ MemoryCache initialized (local development mode)');
    console.log('💡 Memory cache will be cleared on server restart');
  }

  async get(key: string): Promise<string | null> {
    return this.cache.get(key) || null;
  }

  async set(key: string, value: string, _ttlSeconds?: number): Promise<void> {
    // TTL is ignored for memory cache - we rely on server restarts
    this.cache.set(key, value);
    // Suppress unused parameter warning
    void _ttlSeconds;
  }

  async increment(key: string): Promise<number> {
    const current = this.cache.get(key);
    const newValue = current ? parseInt(current, 10) + 1 : 1;
    this.cache.set(key, newValue.toString());
    return newValue;
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async expire(_key: string, _ttlSeconds: number): Promise<void> {
    // No-op for memory cache - TTL not needed since server restart clears everything
    // The date in the cache key handles the daily reset
    // Suppress unused parameter warnings
    void _key;
    void _ttlSeconds;
  }

  async exists(key: string): Promise<boolean> {
    return this.cache.has(key);
  }

  /**
   * Get cache statistics (useful for debugging)
   */
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }

  /**
   * Clear all cache entries (useful for testing)
   */
  clear(): void {
    this.cache.clear();
    console.log('🧹 MemoryCache: All entries cleared');
  }
}

