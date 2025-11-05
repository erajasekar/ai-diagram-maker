/**
 * Provider Metadata Store
 * 
 * Dual-backend store for provider metadata that becomes available
 * after streaming completes (in onFinish callback).
 * 
 * This solves the timing issue where messageMetadata callback runs before
 * onFinish has the providerMetadata.
 * 
 * Uses in-memory storage for local development and Redis for production/Vercel.
 */

import { Redis } from '@upstash/redis';
import { config } from '@/lib/config';

interface ProviderMetadataEntry {
  metadata: Record<string, unknown>;
  timestamp: number;
}

/**
 * In-memory implementation for local development
 */
class InMemoryProviderMetadataStore {
  private store: Map<string, ProviderMetadataEntry> = new Map();
  private readonly TTL_MS = 5 * 60 * 1000; // 5 minutes

  async set(messageId: string, metadata: Record<string, unknown>): Promise<void> {
    this.store.set(messageId, {
      metadata,
      timestamp: Date.now()
    });
    
    console.log(`✅ Stored provider metadata in memory: ${messageId}`);
    
    // Clean up old entries
    this.cleanup();
  }

  async get(messageId: string): Promise<Record<string, unknown> | undefined> {
    const entry = this.store.get(messageId);
    
    if (!entry) {
      console.log(`⚠️ Provider metadata not found in memory: ${messageId}`);
      return undefined;
    }
    
    // Check if expired
    if (Date.now() - entry.timestamp > this.TTL_MS) {
      this.store.delete(messageId);
      console.log(`⚠️ Provider metadata expired in memory: ${messageId}`);
      return undefined;
    }
    
    console.log(`✅ Retrieved provider metadata from memory: ${messageId}`);
    return entry.metadata;
  }

  async delete(messageId: string): Promise<void> {
    this.store.delete(messageId);
    console.log(`✅ Deleted provider metadata from memory: ${messageId}`);
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now - entry.timestamp > this.TTL_MS) {
        this.store.delete(key);
      }
    }
  }
}

/**
 * Redis implementation for production/Vercel
 */
class RedisProviderMetadataStore {
  private redis: Redis | null = null;
  private readonly TTL_SECONDS = 300; // 5 minutes
  private readonly KEY_PREFIX = 'provider-metadata:';

  private getRedis(): Redis {
    if (!this.redis) {
      const redisUrl = config.redis.url;
      const redisToken = config.redis.token;

      if (!redisUrl || !redisToken) {
        throw new Error(
          'Redis configuration missing. Set REDIS_URL and REDIS_TOKEN (or Vercel KV variables) environment variables.'
        );
      }

      this.redis = new Redis({
        url: redisUrl,
        token: redisToken,
      });

      console.log('✅ ProviderMetadataStore initialized with Redis');
    }
    
    return this.redis;
  }

  private getKey(messageId: string): string {
    return `${this.KEY_PREFIX}${messageId}`;
  }

  async set(messageId: string, metadata: Record<string, unknown>): Promise<void> {
    try {
      const redis = this.getRedis();
      const key = this.getKey(messageId);
      
      await redis.set(key, JSON.stringify(metadata), { ex: this.TTL_SECONDS });
      
      console.log(`✅ Stored provider metadata in Redis: ${key} (TTL: ${this.TTL_SECONDS}s)`);
    } catch (error) {
      console.error('❌ Error storing provider metadata in Redis:', error);
      throw error;
    }
  }

  async get(messageId: string): Promise<Record<string, unknown> | undefined> {
    try {
      const redis = this.getRedis();
      const key = this.getKey(messageId);
      
      const value = await redis.get(key);
      
      if (!value) {
        console.log(`⚠️ Provider metadata not found in Redis: ${key}`);
        return undefined;
      }
      
      // Upstash Redis automatically deserializes JSON
      // If value is already an object, use it directly
      // If it's a string, parse it (for backwards compatibility)
      let metadata: Record<string, unknown>;
      if (typeof value === 'string') {
        metadata = JSON.parse(value) as Record<string, unknown>;
      } else if (typeof value === 'object' && value !== null) {
        metadata = value as Record<string, unknown>;
      } else {
        console.error(`❌ Unexpected value type from Redis: ${typeof value}`, value);
        return undefined;
      }
      
      console.log(`✅ Retrieved provider metadata from Redis: ${key}`);
      
      return metadata;
    } catch (error) {
      console.error('❌ Error retrieving provider metadata from Redis:', error);
      return undefined;
    }
  }

  async delete(messageId: string): Promise<void> {
    try {
      const redis = this.getRedis();
      const key = this.getKey(messageId);
      
      await redis.del(key);
      console.log(`✅ Deleted provider metadata from Redis: ${key}`);
    } catch (error) {
      console.error('❌ Error deleting provider metadata from Redis:', error);
    }
  }
}

/**
 * Factory function to create the appropriate store based on CACHE_PROVIDER
 */
function createProviderMetadataStore(): InMemoryProviderMetadataStore | RedisProviderMetadataStore {
  const cacheProvider = config.rateLimit.cacheProvider;
  
  if (cacheProvider === 'redis') {
    console.log('📦 Using Redis for provider metadata store (production mode)');
    return new RedisProviderMetadataStore();
  } else {
    console.log('📦 Using in-memory provider metadata store (development mode)');
    return new InMemoryProviderMetadataStore();
  }
}

// Declare global type for Next.js module caching
declare global {
  var providerMetadataStoreInstance: InMemoryProviderMetadataStore | RedisProviderMetadataStore | undefined;
}

/**
 * Singleton instance that persists across Next.js hot reloads
 * Uses global variable pattern to ensure same instance across all API routes
 */
export const providerMetadataStore = 
  global.providerMetadataStoreInstance ?? 
  (global.providerMetadataStoreInstance = createProviderMetadataStore());

