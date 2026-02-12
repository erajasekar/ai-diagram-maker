/**
 * Icon-related TypeScript types
 */

// Re-export Icon type from generated API client for consistency
export type { Icon as IconSearchResult } from '@/lib/api/icon-api/models';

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
