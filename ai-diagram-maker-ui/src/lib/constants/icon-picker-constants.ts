/**
 * Icon Picker Constants
 * Centralized configuration for icon picker feature
 */

/**
 * API Configuration
 */
export const ICON_API_CONFIG = {
    /** Request timeout in milliseconds */
    TIMEOUT_MS: 5000,
    /** Default limit for icon queries */
    DEFAULT_LIMIT: 100,
    /** Default page size for pagination */
    PAGE_SIZE: 50,
    /** Maximum icons per request */
    MAX_LIMIT: 500,
} as const;

/**
 * Cache Configuration
 */
export const ICON_CACHE_CONFIG = {
    /** Cache TTL for categories (24 hours) */
    CATEGORIES_TTL_SECONDS: 24 * 60 * 60,
    /** Cache TTL for icons and search results (7 days) */
    ICONS_TTL_SECONDS: 7 * 24 * 60 * 60,
    /** Cache key prefix for categories */
    CATEGORIES_KEY: 'icon:categories:list',
    /** Cache key prefix for category icons */
    CATEGORY_PREFIX: 'icon:category:',
    /** Cache key prefix for search results */
    SEARCH_PREFIX: 'icon:search:',
} as const;

/**
 * Valid icon categories
 */
export const VALID_ICON_CATEGORIES = [
    'arrows',
    'aws',
    'azure',
    'dev',
    'emotions',
    'essentials',
    'gcp',
    'icons',
    'images',
    'infra',
    'social',
    'tech',
] as const;

export type ValidIconCategory = typeof VALID_ICON_CATEGORIES[number];

/**
 * UI Configuration
 */
export const ICON_PICKER_UI_CONFIG = {
    /** Modal dimensions */
    MODAL_WIDTH: 'w-[400px]',
    MODAL_HEIGHT: 'h-[450px]',
    /** Grid columns for icon display */
    GRID_COLUMNS: 'grid-cols-5',
    /** Grid columns for loading skeletons */
    SKELETON_GRID_COLUMNS: 'grid-cols-6',
    /** Number of skeleton items to show while loading */
    SKELETON_CATEGORY_COUNT: 6,
    SKELETON_ICON_COUNT: 24,
    /** Icon card image sizes */
    ICON_SIZE_DEFAULT: 32,
    ICON_SIZE_COMPACT: 24,
    /** Search debounce delay in milliseconds */
    SEARCH_DEBOUNCE_MS: 300,
    /** Modal close animation delay in milliseconds */
    MODAL_CLOSE_DELAY_MS: 200,
    /** Infinite scroll trigger margin */
    SCROLL_ROOT_MARGIN: '200px',
} as const;

/**
 * Validation limits
 */
export const ICON_VALIDATION = {
    MIN_LIMIT: 1,
    MAX_LIMIT: 500,
    MIN_OFFSET: 0,
} as const;
