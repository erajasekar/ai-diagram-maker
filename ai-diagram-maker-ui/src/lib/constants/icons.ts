/**
 * Icon-related constants
 */

/**
 * Icon cache configuration
 * Note: Server-side caching is implemented in /src/app/api/v1/icons/search/route.ts
 * Uses Redis/Memory cache based on CACHE_PROVIDER environment variable
 */
export const ICON_CACHE_CONFIG = {
    EXPIRY_MS: 7 * 24 * 60 * 60 * 1000, // 7 days - used for cache TTL
} as const;

/**
 * Icon enrichment configuration
 */
export const ICON_ENRICHMENT_CONFIG = {
    PARALLEL_REQUESTS: true,
    TIMEOUT_MS: 5000,
    SMART_SEARCH_TIMEOUT_MS: 30000, // 30 seconds for batch smart search
} as const;

/**
 * LocalStorage key for icons enabled state
 */
export const ICONS_ENABLED_STORAGE_KEY = 'iconsEnabled';

/**
 * LocalStorage key for color theme preference
 */
export const COLOR_THEME_STORAGE_KEY = 'color-theme-preference';

/**
 * LocalStorage key for diagram color mode (light/dark), independent of the app UI theme
 */
export const DIAGRAM_COLOR_MODE_STORAGE_KEY = 'diagram-color-mode';

/**
 * Regular expressions for D2 icon insertion
 */
export const ICON_REGEX = {
    NODE_DEFINITION: /^([^:]+):/,
    ICON_PROPERTY: /^\s*icon:\s*/,
    WHITESPACE: /^\s*/,
} as const;
