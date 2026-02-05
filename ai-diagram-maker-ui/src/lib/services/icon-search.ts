/**
 * Icon search service - handles API communication for icon searches
 */

import type { IconSearchResult } from '@/types/icons';
import { ICON_ENRICHMENT_CONFIG } from '@/lib/constants/icons';
import { getCachedIcon, cacheIcon } from '@/lib/utils/icon-cache';

/**
 * Detect if query is likely a person name
 */
function isPersonName(query: string): boolean {
    const normalizedQuery = query.toLowerCase();
    
    // Common person names in diagrams
    const commonNames = [
        'alice', 'bob', 'charlie', 'david', 'eve', 'frank',
        'user', 'client', 'customer', 'actor', 'participant',
        'admin', 'developer', 'manager', 'operator'
    ];
    
    return commonNames.includes(normalizedQuery);
}

/**
 * Get fallback search terms based on query context
 */
function getFallbackTerms(query: string): string[] {
    const normalizedQuery = query.toLowerCase();
    
    // Person names → user/person icon
    if (isPersonName(normalizedQuery)) {
        return ['user', 'person', 'profile', 'account'];
    }
    
    // No generic fallbacks for other terms
    // Let API fuzzy search handle technical terms
    return [];
}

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
 * Search for icon with retry logic
 */
async function searchIconWithRetry(
    query: string,
    maxRetries: number = ICON_ENRICHMENT_CONFIG.MAX_RETRIES
): Promise<string | null> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        const result = await searchIconAPI(query);

        if (result !== null) {
            return result;
        }

        if (attempt < maxRetries - 1) {
            await new Promise(resolve =>
                setTimeout(resolve, ICON_ENRICHMENT_CONFIG.RETRY_DELAY_MS)
            );
        }
    }

    return null;
}

/**
 * Search for icon URL with caching and intelligent fallbacks
 */
export async function searchIcon(query: string): Promise<string | null> {
    if (!query || query.trim() === '') {
        return null;
    }

    const normalizedQuery = query.trim();

    // Check cache first
    const cached = getCachedIcon(normalizedQuery);
    if (cached !== undefined) {
        console.log(`💾 Cache hit for "${normalizedQuery}": ${cached ? 'found' : 'no result'}`);
        return cached;
    }

    console.log(`🔍 Searching icon for: "${normalizedQuery}"`);

    // Try primary search with API fuzzy matching
    let iconUrl = await searchIconWithRetry(normalizedQuery);

    // If no result, try context-aware fallbacks
    if (!iconUrl) {
        const fallbackTerms = getFallbackTerms(normalizedQuery);
        
        if (fallbackTerms.length > 0) {
            console.log(`🔄 Trying fallback terms for "${normalizedQuery}": ${fallbackTerms.join(', ')}`);
            
            for (const fallbackTerm of fallbackTerms) {
                iconUrl = await searchIconWithRetry(fallbackTerm);
                
                if (iconUrl) {
                    console.log(`✅ Icon found using fallback "${fallbackTerm}": ${iconUrl}`);
                    break;
                }
            }
        }
    }

    if (iconUrl) {
        console.log(`✅ Icon found for "${normalizedQuery}": ${iconUrl}`);
    } else {
        console.log(`❌ No icon found for "${normalizedQuery}"`);
    }

    // Cache result (even if null)
    cacheIcon(normalizedQuery, iconUrl);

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
