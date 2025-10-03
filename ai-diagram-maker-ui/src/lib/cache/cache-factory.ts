/**
 * Cache Factory
 * 
 * Creates the appropriate cache implementation based on environment configuration.
 * Automatically switches between Redis (production) and Memory (local development).
 */

import { ICache } from './cache-interface';
import { RedisCache } from './redis-cache';
import { MemoryCache } from './memory-cache';
import { config } from '@/lib/config';

let cacheInstance: ICache | null = null;

/**
 * Get the singleton cache instance
 * Automatically selects the appropriate implementation based on CACHE_PROVIDER env var
 */
export function getCache(): ICache {
  if (cacheInstance) {
    return cacheInstance;
  }

  const cacheProvider = config.rateLimit.cacheProvider;

  console.log(`🔧 Initializing cache with provider: ${cacheProvider}`);

  try {
    if (cacheProvider === 'redis') {
      cacheInstance = new RedisCache();
    } else {
      cacheInstance = new MemoryCache();
    }

    return cacheInstance;
  } catch (error) {
    console.error('❌ Failed to initialize cache:', error);
    
    // Fallback to memory cache if Redis fails
    if (cacheProvider === 'redis') {
      console.warn('⚠️  Falling back to MemoryCache due to Redis initialization failure');
      cacheInstance = new MemoryCache();
      return cacheInstance;
    }
    
    throw error;
  }
}

/**
 * Reset cache instance (useful for testing)
 */
export function resetCache(): void {
  cacheInstance = null;
}

