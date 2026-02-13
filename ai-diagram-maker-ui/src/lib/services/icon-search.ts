/**
 * Icon search service - handles API communication for icon searches
 * Server-side caching is handled in the API route using Redis/Memory cache
 */

import type { IconSearchResult } from '@/types/icons';
import { ICON_ENRICHMENT_CONFIG } from '@/lib/constants/icons';
import { logIconSearchAction, trackMissingIconAction } from '@/app/actions/icon-analytics-actions';
import type {
    BatchSmartSearchRequest,
    BatchSmartSearchResult,
    BatchNode,
    DiagramContext
} from '@/lib/api/icon-api/models';

/**
 * Search for an icon using the semantic search API (via Next.js API route)
 */
async function searchIconAPI(query: string): Promise<string | null> {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(
            () => controller.abort(),
            ICON_ENRICHMENT_CONFIG.TIMEOUT_MS
        );

        const response = await fetch(
            `/api/icons/search?q=${encodeURIComponent(query)}&limit=1`,
            {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
            }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
            console.warn(`Icon search failed for "${query}": ${response.statusText}`);
            return null;
        }

        const data = await response.json();
        const results = (data.results || data.icons) as IconSearchResult[];

        if (!results || results.length === 0) {
            return null;
        }

        return results[0].url || null;
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            console.warn(`Icon search timeout for "${query}"`);
        } else {
            console.error(`Icon search error for "${query}":`, error);
        }
        return null;
    }
}

/**
 * Search for icon URL with server-side caching
 * Caching is handled in the API route using Redis/Memory cache based on CACHE_PROVIDER
 */
export async function searchIcon(query: string): Promise<string | null> {
    if (!query || query.trim() === '') {
        return null;
    }

    const normalizedQuery = query.trim();

    console.log(`🔍 Searching icon for: "${normalizedQuery}"`);

    // Search using API (which has server-side Redis/Memory cache)
    const iconUrl = await searchIconAPI(normalizedQuery);

    if (iconUrl) {
        console.log(`✅ Icon found for "${normalizedQuery}": ${iconUrl}`);

        // Log successful search (async, don't block)
        logIconSearchAction(normalizedQuery, iconUrl)
            .catch(err => console.error('Failed to log icon search:', err));
    } else {
        console.log(`❌ No icon found for "${normalizedQuery}"`);

        // Track missing icon (async, don't block)
        trackMissingIconAction(normalizedQuery)
            .catch(err => console.error('Failed to track missing icon:', err));
    }

    return iconUrl;
}

/**
 * Search for multiple icons in parallel
 */
export async function searchIconsBatch(queries: string[]): Promise<Map<string, string | null>> {
    const results = new Map<string, string | null>();

    if (ICON_ENRICHMENT_CONFIG.PARALLEL_REQUESTS) {
        const promises = queries.map(async (query) => {
            const url = await searchIcon(query);
            return { query, url };
        });

        const settled = await Promise.allSettled(promises);

        settled.forEach((result) => {
            if (result.status === 'fulfilled') {
                results.set(result.value.query, result.value.url);
            }
        });
    } else {
        // Sequential fallback
        for (const query of queries) {
            const url = await searchIcon(query);
            results.set(query, url);
        }
    }

    return results;
}
// ============================================================================
// Smart Search Functions (Batch API with LLM Intelligence)
// ============================================================================

/**
 * Smart icon search using batch API with intelligent caching and LLM selection
 * This is the modern approach that replaces one-by-one searches
 * 
 * Features:
 * - Batch processing of multiple nodes at once
 * - Server-side caching with Redis/Memory
 * - LLM-powered context-aware icon selection
 * - Analytics tracking for successful and failed searches
 * 
 * @param nodes - Array of nodes with id, label, and optional context
 * @param diagramContext - Optional diagram-level context for better icon matching
 * @returns Map of node id to icon URL
 */
export async function searchIconsSmartBatch(
    nodes: BatchNode[],
    diagramContext?: DiagramContext
): Promise<Map<string, string | null>> {
    const results = new Map<string, string | null>();

    // Validate input
    if (!nodes || nodes.length === 0) {
        console.warn('🚫 RAJA Smart search called with empty nodes array');
        return results;
    }

    console.log(`🔍 RAJA Starting smart icon search for ${nodes.length} nodes`);

    try {
        // Prepare batch request
        const batchRequest: BatchSmartSearchRequest = {
            nodes,
            diagramContext,
            topK: 5, // Get top 5 candidates for LLM to choose from
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(
            () => controller.abort(),
            ICON_ENRICHMENT_CONFIG.SMART_SEARCH_TIMEOUT_MS
        );

        // Call smart search API on the UI's own route (which then calls the icon service)
        const smartSearchUrl = '/api/icons/smart-search';

        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };

        const response = await fetch(smartSearchUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(batchRequest),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            console.error(`❌ RAJA Smart search failed: ${response.status} ${response.statusText} (URL: ${smartSearchUrl})`);

            // Fallback: return null for all nodes
            nodes.forEach(node => results.set(node.id, null));
            return results;
        }

        const data = await response.json() as BatchSmartSearchResult;

        // Process results
        nodes.forEach(node => {
            const result = data.results[node.id];
            if (result && result.iconUrl) {
                results.set(node.id, result.iconUrl);
                console.log(`✅ RAJA Icon found for node "${node.id}" (${node.label}): ${result.iconUrl}`);
            } else {
                results.set(node.id, null);
                console.log(`❌ RAJA No icon found for node "${node.id}" (${node.label})`);
            }
        });

        // Log metadata
        if (data.metadata) {
            console.log(
                `📊 RAJA Smart search complete: ${data.metadata.successCount}/${data.metadata.totalNodes} successful ` +
                `(${data.metadata.executionTimeMs}ms total)`
            );
        }

        return results;

    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            console.error('⏱️ RAJA Smart icon search timeout');
        } else {
            console.error('❌ RAJA Smart icon search error:', error);
        }

        // Return null for all nodes on error
        nodes.forEach(node => results.set(node.id, null));
        return results;
    }
}

/**
 * Create BatchNode from simple query string
 * Helper function to convert simple string queries to BatchNode format
 */
function createBatchNode(id: string, label: string): BatchNode {
    return {
        id,
        label: label.trim(),
    };
}

/**
 * Smart search for multiple icons using queries
 * Wrapper around searchIconsSmartBatch for backward compatibility
 * 
 * @param queries - Array of search query strings
 * @returns Map of query to icon URL
 */
export async function searchIconsSmartBatchByQueries(
    queries: string[]
): Promise<Map<string, string | null>> {
    // Convert queries to BatchNode format
    const nodes = queries.map((query, index) =>
        createBatchNode(`node-${index}`, query)
    );

    // Call smart search
    const results = await searchIconsSmartBatch(nodes);

    // Convert results back to query-based map
    const queryResults = new Map<string, string | null>();
    queries.forEach((query, index) => {
        const nodeId = `node-${index}`;
        queryResults.set(query, results.get(nodeId) || null);
    });

    return queryResults;
}