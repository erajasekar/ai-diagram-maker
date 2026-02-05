/**
 * Icon-related TypeScript types
 */

/**
 * Result from icon search API
 */
export interface IconSearchResult {
    url: string;
    name: string;
    category?: string;
    subcategory?: string;
}

/**
 * Information about a D2 node for icon enrichment
 */
export interface NodeInfo {
    id: string;
    label?: string;
    range: {
        start: number;
        end: number;
    };
}

/**
 * Result of icon enrichment operation
 */
export interface IconEnrichmentResult {
    enrichedCode: string;
    iconCount: number;
    failedNodes?: string[];
}

/**
 * Icon search cache entry
 */
export interface IconCacheEntry {
    url: string | null;
    timestamp: number;
}

/**
 * Icon enrichment progress callback
 */
export type IconProgressCallback = (nodeId: string, iconUrl: string | null) => void;
