/**
 * Icon Search API Route - Proxies requests to the external icon search service
 * Uses Orval-generated client for type-safe API calls
 *
 * GET /api/v1/icons/search?q=...&limit=... — used by icon enrichment (cache-first, returns results)
 * POST /api/v1/icons/search — body { query, category?, limit } — used by picker/API clients
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { searchIcons } from '@/lib/api/icon-api/icons/icons';
import type { SearchResult, SearchRequest } from '@/lib/api/icon-api/models';
import { ICON_CACHE_CONFIG } from '@/lib/constants/icon-picker-constants';
import { config } from '@/lib/config';
import {
    validateIconApiKey,
    tryGetFromCache,
    saveToCache,
    executeWithTimeout,
    createErrorResponse,
} from '@/lib/utils/icon-api-helper';

const GET_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const GET_CACHE_KEY_PREFIX = 'icon:search:';
const GET_TIMEOUT_MS = 5000;

function getGetCacheKey(query: string, limit: number): string {
    return `${GET_CACHE_KEY_PREFIX}${query.toLowerCase()}:${limit}`;
}

/**
 * Generate cache key for an icon query (POST)
 */
function getCacheKey(query: string, category: string | undefined, limit: number): string {
    const cat = category ? `:${category}` : '';
    return `${ICON_CACHE_CONFIG.SEARCH_PREFIX}${query.toLowerCase()}${cat}:${limit}`;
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

        const cache = getCache();
        const cacheKey = getGetCacheKey(query, limitNum);

        try {
            const cachedResult = await cache.get(cacheKey);
            if (cachedResult) {
                console.log(`💾 Cache hit for icon search: "${query}"`);
                return NextResponse.json(JSON.parse(cachedResult));
            }
        } catch (cacheError) {
            console.warn('⚠️ Cache read error, continuing with search:', cacheError);
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), GET_TIMEOUT_MS);

        try {
            const response = await searchIcons(
                { query, limit: limitNum },
                { signal: controller.signal }
            );
            clearTimeout(timeoutId);

            if (response.status !== 200) {
                return NextResponse.json(
                    {
                        error: `Icon search failed with status ${response.status}`,
                        details: response.data,
                    },
                    { status: response.status }
                );
            }

            const searchResult = response.data as SearchResult;
            const responseData = {
                results: searchResult.icons,
                total: searchResult.total,
                query: searchResult.query,
                took: searchResult.took,
            };

            cache.set(cacheKey, JSON.stringify(responseData), GET_CACHE_TTL_SECONDS).catch((err) =>
                console.error('Failed to cache icon search result:', err)
            );

            return NextResponse.json(responseData);
        } catch (fetchError) {
            clearTimeout(timeoutId);
            if (fetchError instanceof Error && fetchError.name === 'AbortError') {
                return NextResponse.json({ error: 'Icon search timeout' }, { status: 504 });
            }
            throw fetchError;
        }
    } catch (error) {
        console.error('❌ Icon search API error:', error);
        return NextResponse.json(
            {
                error: 'Internal server error',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        // Validate API key
        const apiKeyOrError = validateIconApiKey();
        if (apiKeyOrError instanceof NextResponse) {
            return apiKeyOrError;
        }

        // Parse request body
        const body = (await request.json()) as SearchRequest;

        const { query, category, limit = 100 } = body;

        if (!query || query.trim().length === 0) {
            console.error('❌ Search query is missing or empty:', { query, body });
            return NextResponse.json(
                { error: 'Query is required and must not be empty' },
                { status: 400 }
            );
        }

        // Check cache first
        const cacheKey = getCacheKey(query, category, limit);
        const cachedResult = await tryGetFromCache<SearchResult>(cacheKey);
        if (cachedResult) {
            return NextResponse.json(cachedResult);
        }

        // Execute API call with timeout
        const response = await executeWithTimeout((signal) =>
            searchIcons(
                {
                    query,
                    category: category as any,
                    limit,
                },
                { signal }
            )
        );

        // Check response status
        if (response.status !== 200) {
            console.error(`❌ Icon search failed: ${response.status}`);
            return NextResponse.json(
                {
                    error: `Icon search failed with status ${response.status}`,
                    details: response.data,
                },
                { status: response.status }
            );
        }

        const searchResult = response.data as SearchResult;

        // Cache the result (async, don't block response)
        saveToCache(cacheKey, searchResult, ICON_CACHE_CONFIG.ICONS_TTL_SECONDS);

        return NextResponse.json(searchResult);
    } catch (error) {
        if (error instanceof Error && error.message === 'Request timeout') {
            console.error('⏱️ Icon search timeout');
            return NextResponse.json({ error: 'Icon search timeout' }, { status: 504 });
        }

        return createErrorResponse(error, 'Icon search API error');
    }
}
