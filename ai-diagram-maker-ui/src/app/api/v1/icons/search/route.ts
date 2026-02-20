/**
 * Icon Search API Route - Proxies requests to the external icon search service
 * Uses Orval-generated client for type-safe API calls
 * 
 * POST endpoint for searching icons by query
 */

import { NextRequest, NextResponse } from 'next/server';
import { searchIcons } from '@/lib/api/icon-api/icons/icons';
import type { SearchResult, SearchRequest } from '@/lib/api/icon-api/models';
import { ICON_CACHE_CONFIG } from '@/lib/constants/icon-picker-constants';
import {
    validateIconApiKey,
    tryGetFromCache,
    saveToCache,
    executeWithTimeout,
    createErrorResponse,
} from '@/lib/utils/icon-api-helper';

/**
 * Generate cache key for an icon query
 */
function getCacheKey(query: string, category: string | undefined, limit: number): string {
    const cat = category ? `:${category}` : '';
    return `${ICON_CACHE_CONFIG.SEARCH_PREFIX}${query.toLowerCase()}${cat}:${limit}`;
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
        const cacheKey = getCacheKey(query, category, limit);
        const cachedResult = await tryGetFromCache<SearchResult>(cacheKey);
        if (cachedResult) {
            return NextResponse.json(cachedResult);
        }

        console.log(
            `🔍 Icon search request: query="${query}", category=${category || 'all'}, limit=${limit}`
        );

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
        console.log(
            `✅ Icon search success: found ${searchResult.icons.length} results for "${query}" (total: ${searchResult.total})`
        );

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
