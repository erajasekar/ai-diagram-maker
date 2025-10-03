/**
 * Cache Interface
 * 
 * Abstraction for key-value cache operations.
 * Implementations include Redis for production and in-memory for local development.
 */

export interface ICache {
  /**
   * Get a value from the cache
   * @param key - Cache key
   * @returns The cached value or null if not found
   */
  get(key: string): Promise<string | null>;

  /**
   * Set a value in the cache with optional TTL
   * @param key - Cache key
   * @param value - Value to store
   * @param ttlSeconds - Time to live in seconds (optional)
   */
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;

  /**
   * Increment a numeric value in the cache
   * @param key - Cache key
   * @returns The new value after increment
   */
  increment(key: string): Promise<number>;

  /**
   * Delete a key from the cache
   * @param key - Cache key
   */
  delete(key: string): Promise<void>;

  /**
   * Set expiration time for a key
   * @param key - Cache key
   * @param ttlSeconds - Time to live in seconds
   */
  expire(key: string, ttlSeconds: number): Promise<void>;

  /**
   * Check if a key exists in the cache
   * @param key - Cache key
   * @returns True if key exists, false otherwise
   */
  exists(key: string): Promise<boolean>;
}

