/**
 * Rate Limiter Service
 * 
 * Implements rate limiting for browser fingerprint-based requests.
 * Uses cache abstraction (Redis or Memory) for tracking request counts.
 * 
 * Features:
 * - Daily request limits per browser fingerprint
 * - Automatic reset at midnight UTC
 * - Detailed rate limit information in responses
 */

import { getCache } from '@/lib/cache/cache-factory';
import { config } from '@/lib/config';

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  total: number;
}

export class RateLimiter {
  private cache = getCache();
  private maxRequestsPerDay: number;

  constructor() {
    this.maxRequestsPerDay = config.rateLimit.maxRequestsPerDay;
    console.log(`🔧 RateLimiter initialized with limit: ${this.maxRequestsPerDay} requests/day`);
  }

  /**
   * Get the cache key for a browser fingerprint
   */
  private getCacheKey(fingerprint: string): string {
    const today = this.getTodayString();
    return `rate_limit:fingerprint:${fingerprint}:${today}`;
  }

  /**
   * Get today's date in YYYY-MM-DD format (UTC)
   */
  private getTodayString(): string {
    const now = new Date();
    return now.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  /**
   * Get the reset time (midnight UTC tomorrow)
   */
  private getResetTime(): Date {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Check if a request is allowed and increment counter
   * @param fingerprint - Browser fingerprint
   * @returns Rate limit result with allowed status and metadata
   */
  async checkRateLimit(fingerprint: string): Promise<RateLimitResult> {
    if (!fingerprint || fingerprint.trim().length === 0) {
      throw new Error('Browser fingerprint is required for rate limiting');
    }

    const cacheKey = this.getCacheKey(fingerprint);
    const resetAt = this.getResetTime();

    try {
      // Get current count
      const currentCountStr = await this.cache.get(cacheKey);
      const currentCount = currentCountStr ? parseInt(currentCountStr, 10) : 0;

      // Check if limit exceeded
      if (currentCount >= this.maxRequestsPerDay) {
        console.warn(`⚠️  Rate limit exceeded for fingerprint: ${fingerprint.substring(0, 8)}...`);
        
        return {
          allowed: false,
          remaining: 0,
          resetAt,
          total: this.maxRequestsPerDay,
        };
      }

      // Increment counter
      const newCount = await this.cache.increment(cacheKey);
      
      // Set TTL on first request (48 hours for cleanup, actual reset is by date in key)
      if (newCount === 1) {
        await this.cache.expire(cacheKey, 48 * 60 * 60); // 48 hours
      }

      const remaining = Math.max(0, this.maxRequestsPerDay - newCount);

      console.log(
        `✅ Rate limit check passed for fingerprint: ${fingerprint.substring(0, 8)}... ` +
        `(${newCount}/${this.maxRequestsPerDay}, ${remaining} remaining)`
      );

      return {
        allowed: true,
        remaining,
        resetAt,
        total: this.maxRequestsPerDay,
      };
    } catch (error) {
      console.error('❌ Rate limit check failed:', error);
      
      // On error, allow the request but log the issue
      // This prevents rate limiting from blocking all requests if cache fails
      return {
        allowed: true,
        remaining: this.maxRequestsPerDay,
        resetAt,
        total: this.maxRequestsPerDay,
      };
    }
  }

  /**
   * Get current rate limit status without incrementing
   * @param fingerprint - Browser fingerprint
   * @returns Current rate limit information
   */
  async getRateLimitStatus(fingerprint: string): Promise<RateLimitResult> {
    if (!fingerprint || fingerprint.trim().length === 0) {
      throw new Error('Browser fingerprint is required');
    }

    const cacheKey = this.getCacheKey(fingerprint);
    const resetAt = this.getResetTime();

    try {
      const currentCountStr = await this.cache.get(cacheKey);
      const currentCount = currentCountStr ? parseInt(currentCountStr, 10) : 0;
      const remaining = Math.max(0, this.maxRequestsPerDay - currentCount);

      return {
        allowed: currentCount < this.maxRequestsPerDay,
        remaining,
        resetAt,
        total: this.maxRequestsPerDay,
      };
    } catch (error) {
      console.error('❌ Failed to get rate limit status:', error);
      
      return {
        allowed: true,
        remaining: this.maxRequestsPerDay,
        resetAt,
        total: this.maxRequestsPerDay,
      };
    }
  }

  /**
   * Reset rate limit for a specific fingerprint (admin function)
   * @param fingerprint - Browser fingerprint to reset
   */
  async resetRateLimit(fingerprint: string): Promise<void> {
    if (!fingerprint || fingerprint.trim().length === 0) {
      throw new Error('Browser fingerprint is required');
    }

    const cacheKey = this.getCacheKey(fingerprint);
    
    try {
      await this.cache.delete(cacheKey);
      console.log(`✅ Rate limit reset for fingerprint: ${fingerprint.substring(0, 8)}...`);
    } catch (error) {
      console.error('❌ Failed to reset rate limit:', error);
      throw error;
    }
  }
}

/**
 * Singleton rate limiter instance
 */
let rateLimiterInstance: RateLimiter | null = null;

/**
 * Get the singleton rate limiter instance
 */
export function getRateLimiter(): RateLimiter {
  if (!rateLimiterInstance) {
    rateLimiterInstance = new RateLimiter();
  }
  return rateLimiterInstance;
}

/**
 * Reset rate limiter instance (useful for testing)
 */
export function resetRateLimiter(): void {
  rateLimiterInstance = null;
}

