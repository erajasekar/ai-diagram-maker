/**
 * Icon Search API Route - Proxies requests to the external icon search service
 * Uses Orval-generated client for type-safe API calls
 * 
 * POST endpoint for searching icons by query
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { searchIcons } from '@/lib/api/icon-api/icons/icons';
import type { SearchResult, SearchRequest } from '@/lib/api/icon-api/models';
import { config } from '@/lib/config';

const TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'icon:search:';

/**
 * Generate cache key for an icon query
 */
function getCacheKey(query: string, category: string | undefined, limit: number): string {
    const cat = category ? `:${category}` : '';
    return `${CACHE_KEY_PREFIX}${query.toLowerCase()}${cat}:${limit}`;
}

export async function POST(request: NextRequest) {
    try {
        const apiKey = config.icon.apiKey?.trim();

        if (!apiKey) {
            console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
            return NextResponse.json(
                { error: 'Icon API key not configured' },
                { status: 500 }
            );
        }

        // Parse request body
        const body = await request.json() as SearchRequest;
        console.log('🔍 Search request body:', JSON.stringify(body));

        const { query, category, limit = 100 } = body;

        if (!query || query.trim().length === 0) {
            console.error('❌ Search query is missing or empty:', { query, body });
            return NextResponse.json(
                { error: 'Query is required and must not be empty' },
                { status: 400 }
            );
        }

        // Check cache first
        const cache = getCache();
        const cacheKey = getCacheKey(query, category, limit);

        try {
            const cachedResult = await cache.get(cacheKey);
            if (cachedResult) {
                console.log(`💾 Cache hit for icon search: "${query}"`);
                return NextResponse.json(JSON.parse(cachedResult));
            }
        } catch (cacheError) {
            console.warn('⚠️ Cache read error, continuing with search:', cacheError);
        }

        console.log(`🔍 Icon search request: query="${query}", category=${category || 'all'}, limit=${limit}`);

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            // Use orval-generated client for type-safe API call
            const response = await searchIcons(
                {
                    query,
                    category: category as any,
                    limit,
                },
                {
                    signal: controller.signal,
                }
            );

            clearTimeout(timeoutId);

            // Check response status
            if (response.status !== 200) {
                console.error(`❌ Icon search failed: ${response.status}`);
                return NextResponse.json(
                    {
                        error: `Icon search failed with status ${response.status}`,
                        details: response.data
                    },
                    { status: response.status }
                );
            }

            const searchResult = response.data as SearchResult;
            console.log(`✅ Icon search success: found ${searchResult.icons.length} results for "${query}" (total: ${searchResult.total})`);

            // Cache the result (async, don't block response)
            cache.set(cacheKey, JSON.stringify(searchResult), CACHE_TTL_SECONDS)
                .catch(err => console.error('Failed to cache icon search result:', err));

            return NextResponse.json(searchResult);
        } catch (fetchError) {
            clearTimeout(timeoutId);

            if (fetchError instanceof Error && fetchError.name === 'AbortError') {
                console.error(`⏱️ Icon search timeout for "${query}"`);
                return NextResponse.json(
                    { error: 'Icon search timeout' },
                    { status: 504 }
                );
            }

            throw fetchError;
        }
    } catch (error) {
        console.error('❌ Icon search API error:', error);
        return NextResponse.json(
            { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
