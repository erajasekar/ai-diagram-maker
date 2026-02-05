/**
 * Icon cache utility for storing and retrieving icon search results
 */

import type { IconCacheEntry } from '@/types/icons';
import { ICON_CACHE_CONFIG } from '@/lib/constants/icons';

/**
 * In-memory cache for icon searches during session
 */
const memoryCache = new Map<string, string | null>();

/**
 * Load icon cache from localStorage
 */
export function loadIconCacheFromStorage(): void {
    if (typeof window === 'undefined') return;

    try {
        const cached = localStorage.getItem(ICON_CACHE_CONFIG.STORAGE_KEY);
        if (!cached) return;

        const data = JSON.parse(cached) as Record<string, IconCacheEntry>;
        const now = Date.now();

        // Load non-expired entries into memory cache
        Object.entries(data).forEach(([query, entry]) => {
            if (now - entry.timestamp < ICON_CACHE_CONFIG.EXPIRY_MS) {
                memoryCache.set(query.toLowerCase(), entry.url);
            }
        });
    } catch (error) {
        console.warn('Failed to load icon cache from storage:', error);
    }
}

/**
 * Save icon cache to localStorage
 */
export function saveIconCacheToStorage(): void {
    if (typeof window === 'undefined') return;

    try {
        const data: Record<string, IconCacheEntry> = {};
        const now = Date.now();

        memoryCache.forEach((url, query) => {
            data[query] = { url, timestamp: now };
        });

        // Limit cache size
        const entries = Object.entries(data);
        if (entries.length > ICON_CACHE_CONFIG.MAX_ENTRIES) {
            const limited = entries.slice(-ICON_CACHE_CONFIG.MAX_ENTRIES);
            const limitedData = Object.fromEntries(limited);
            localStorage.setItem(ICON_CACHE_CONFIG.STORAGE_KEY, JSON.stringify(limitedData));
        } else {
            localStorage.setItem(ICON_CACHE_CONFIG.STORAGE_KEY, JSON.stringify(data));
        }
    } catch (error) {
        console.warn('Failed to save icon cache to storage:', error);
    }
}

/**
 * Get cached icon URL for a query
 */
export function getCachedIcon(query: string): string | null | undefined {
    return memoryCache.get(query.toLowerCase());
}

/**
 * Cache an icon URL for a query
 */
export function cacheIcon(query: string, url: string | null): void {
    memoryCache.set(query.toLowerCase(), url);
    saveIconCacheToStorage();
}

/**
 * Clear the icon cache
 */
export function clearIconCache(): void {
    memoryCache.clear();
    if (typeof window !== 'undefined') {
        localStorage.removeItem(ICON_CACHE_CONFIG.STORAGE_KEY);
    }
}

/**
 * Initialize cache by loading from storage
 */
export function initializeIconCache(): void {
    // Clear cache in development to avoid stale data
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
        console.log('🧹 Clearing icon cache (development mode)');
        clearIconCache();
    }

    loadIconCacheFromStorage();
    console.log(`📦 Icon cache initialized: ${memoryCache.size} entries loaded`);
}

/**
 * Get cache statistics
 */
export function getIconCacheStats() {
    return {
        size: memoryCache.size,
        maxSize: ICON_CACHE_CONFIG.MAX_ENTRIES,
    };
}
