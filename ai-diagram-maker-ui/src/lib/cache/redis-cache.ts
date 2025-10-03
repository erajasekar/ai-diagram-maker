/**
 * Redis Cache Implementation
 * 
 * Production-ready cache using Upstash Redis (serverless-friendly).
 * Ideal for Vercel deployments with built-in persistence and clustering.
 * 
 * Features:
 * - Serverless-compatible (HTTP-based)
 * - Automatic connection pooling
 * - Built-in retry logic
 * - Global edge network
 */

import { Redis } from '@upstash/redis';
import { ICache } from './cache-interface';
import { config } from '@/lib/config';

export class RedisCache implements ICache {
  private redis: Redis;

  constructor() {
    const redisUrl = config.redis.url;
    const redisToken = config.redis.token;

    if (!redisUrl || !redisToken) {
      throw new Error(
        'Redis configuration missing. Set REDIS_URL and REDIS_TOKEN environment variables.'
      );
    }

    this.redis = new Redis({
      url: redisUrl,
      token: redisToken,
    });

    console.log('✅ RedisCache initialized (production mode)');
  }

  async get(key: string): Promise<string | null> {
    try {
      const value = await this.redis.get<string>(key);
      return value;
    } catch (error) {
      console.error('❌ RedisCache: Error getting key', key, error);
      throw error;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (ttlSeconds) {
        await this.redis.set(key, value, { ex: ttlSeconds });
      } else {
        await this.redis.set(key, value);
      }
    } catch (error) {
      console.error('❌ RedisCache: Error setting key', key, error);
      throw error;
    }
  }

  async increment(key: string): Promise<number> {
    try {
      const newValue = await this.redis.incr(key);
      return newValue;
    } catch (error) {
      console.error('❌ RedisCache: Error incrementing key', key, error);
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (error) {
      console.error('❌ RedisCache: Error deleting key', key, error);
      throw error;
    }
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.expire(key, ttlSeconds);
    } catch (error) {
      console.error('❌ RedisCache: Error setting expiration for key', key, error);
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error('❌ RedisCache: Error checking existence for key', key, error);
      throw error;
    }
  }
}

