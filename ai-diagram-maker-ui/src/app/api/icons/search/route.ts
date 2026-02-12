/**
 * Icon Search API Route - Proxies requests to the external icon search service
 * Uses Orval-generated client for type-safe API calls
 * 
 * Uses Redis/Memory cache based on CACHE_PROVIDER env var to cache icon search results.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { searchIcons } from '@/lib/api/icon-api/icons/icons';
import type { SearchResult } from '@/lib/api/icon-api/models';
import { config } from '@/lib/config';

const TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'icon:search:';

/**
 * Generate cache key for an icon query
 */
function getCacheKey(query: string, limit: number): string {
    return `${CACHE_KEY_PREFIX}${query.toLowerCase()}:${limit}`;
}

export async function GET(request: NextRequest) {
    try {
        const apiKey = config.icon.apiKey?.trim();

        const searchParams = request.nextUrl.searchParams;
        const query = searchParams.get('q');
        const limit = searchParams.get('limit') || '1';
        const limitNum = parseInt(limit, 10);

        if (!query) {
            return NextResponse.json(
                { error: 'Query parameter "q" is required' },
                { status: 400 }
            );
        }

        if (!apiKey) {
            console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
            return NextResponse.json(
                { error: 'Icon API key not configured' },
                { status: 500 }
            );
        }

        // Check cache first
        const cache = getCache();
        const cacheKey = getCacheKey(query, limitNum);
        
        try {
            const cachedResult = await cache.get(cacheKey);
            if (cachedResult) {
                console.log(`💾 Cache hit for icon search: "${query}"`);
                return NextResponse.json(JSON.parse(cachedResult));
            }
        } catch (cacheError) {
            console.warn('⚠️ Cache read error, continuing with search:', cacheError);
        }

        console.log(`🔍 Icon search request: query="${query}", limit=${limit}`);

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            // Use orval-generated client for type-safe API call
            const response = await searchIcons(
                {
                    query,
                    limit: limitNum,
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
            const urls = searchResult.icons.map(icon => icon.url).filter(Boolean);
            console.log(`✅ Icon search success: found ${searchResult.icons.length} results for "${query}", urls: ${urls.join(', ') || '(none)'}`);

            // Normalize response format: API returns 'icons' but client expects 'results'
            const responseData = {
                results: searchResult.icons,
                total: searchResult.total,
                query: searchResult.query,
                took: searchResult.took,
            };

            // Cache the result (async, don't block response)
            cache.set(cacheKey, JSON.stringify(responseData), CACHE_TTL_SECONDS)
                .catch(err => console.error('Failed to cache icon search result:', err));

            return NextResponse.json(responseData);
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
