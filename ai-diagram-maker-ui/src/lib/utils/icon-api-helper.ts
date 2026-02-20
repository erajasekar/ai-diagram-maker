/**
 * Helper utilities for icon API routes
 * Reduces code repetition across API routes
 */

import { NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { config } from '@/lib/config';
import { ICON_API_CONFIG, ICON_CACHE_CONFIG } from '@/lib/constants/icon-picker-constants';

/**
 * Validate API key and return error response if missing
 */
export function validateIconApiKey(): string | NextResponse {
    const apiKey = config.icon.apiKey?.trim();

    if (!apiKey) {
        console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
        return NextResponse.json(
            { error: 'Icon API key not configured' },
            { status: 500 }
        );
    }

    return apiKey;
}

/**
 * Try to get data from cache
 * @param cacheKey - The cache key to lookup
 * @returns Parsed cache data or null if not found/error
 */
export async function tryGetFromCache<T>(cacheKey: string): Promise<T | null> {
    const cache = getCache();

    try {
        const cachedResult = await cache.get(cacheKey);
        if (cachedResult) {
            console.log(`💾 Cache hit: ${cacheKey}`);
            return JSON.parse(cachedResult) as T;
        }
    } catch (cacheError) {
        console.warn('⚠️ Cache read error, continuing:', cacheError);
    }

    return null;
}

/**
 * Save data to cache (non-blocking)
 * @param cacheKey - The cache key
 * @param data - The data to cache
 * @param ttlSeconds - Time to live in seconds
 */
export function saveToCache(cacheKey: string, data: unknown, ttlSeconds: number): void {
    const cache = getCache();

    cache.set(cacheKey, JSON.stringify(data), ttlSeconds)
        .catch(err => console.error(`Failed to cache ${cacheKey}:`, err));
}

/**
 * Execute API call with timeout handling
 * @param apiCall - The async API call to execute
 * @param timeoutMs - Timeout in milliseconds (defaults to configured timeout)
 * @returns Promise with the API result
 */
export async function executeWithTimeout<T>(
    apiCall: (signal: AbortSignal) => Promise<T>,
    timeoutMs: number = ICON_API_CONFIG.TIMEOUT_MS
): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const result = await apiCall(controller.signal);
        clearTimeout(timeoutId);
        return result;
    } catch (error) {
        clearTimeout(timeoutId);

        if (error instanceof Error && error.name === 'AbortError') {
            throw new Error('Request timeout');
        }

        throw error;
    }
}

/**
 * Create standard error response
 * @param error - The error object
 * @param context - Context message for logging
 * @returns NextResponse with error details
 */
export function createErrorResponse(error: unknown, context: string): NextResponse {
    console.error(`❌ ${context}:`, error);

    return NextResponse.json(
        {
            error: 'Internal server error',
            details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
    );
}

/**
 * Validate pagination parameters
 * @param limit - Items per page
 * @param offset - Offset for pagination
 * @returns Validation error response or null if valid
 */
export function validatePaginationParams(limit: number, offset: number): NextResponse | null {
    if (limit < 1 || limit > ICON_API_CONFIG.MAX_LIMIT) {
        return NextResponse.json(
            { error: `Limit must be between 1 and ${ICON_API_CONFIG.MAX_LIMIT}` },
            { status: 400 }
        );
    }

    if (offset < 0) {
        return NextResponse.json(
            { error: 'Offset must be >= 0' },
            { status: 400 }
        );
    }

    return null;
}
