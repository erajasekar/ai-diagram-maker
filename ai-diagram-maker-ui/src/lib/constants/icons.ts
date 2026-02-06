/**
 * Icon-related constants
 */

/**
 * Icon cache configuration
 * Note: Caching is fully implemented in @/lib/utils/icon-cache.ts
 * This config is used by the cache utility to store/retrieve icon search results
 */
export const ICON_CACHE_CONFIG = {
    STORAGE_KEY: 'icon-search-cache',
    EXPIRY_MS: 7 * 24 * 60 * 60 * 1000, // 7 days
    MAX_ENTRIES: 500,
} as const;

/**
 * Icon enrichment configuration
 */
export const ICON_ENRICHMENT_CONFIG = {
    PARALLEL_REQUESTS: true,
    TIMEOUT_MS: 5000,
} as const;

/**
 * LocalStorage key for icons enabled state
 */
export const ICONS_ENABLED_STORAGE_KEY = 'iconsEnabled';

/**
 * Regular expressions for D2 icon insertion
 */
export const ICON_REGEX = {
    NODE_DEFINITION: /^([^:]+):/,
    ICON_PROPERTY: /^\s*icon:\s*/,
    WHITESPACE: /^\s*/,
} as const;
