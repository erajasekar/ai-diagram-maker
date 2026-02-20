/**
 * Category Icons API Route - Proxies requests to get icons by category
 * Uses Orval-generated client for type-safe API calls
 * Supports pagination via limit and offset query parameters
 */

import { NextRequest, NextResponse } from 'next/server';
import { getIconsByCategory } from '@/lib/api/icon-api/icons/icons';
import type { CategoryFilterResult } from '@/lib/api/icon-api/models';
import { getCache } from '@/lib/cache/cache-factory';
import { config } from '@/lib/config';

const TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'icon:category:';

/**
 * Generate cache key for a category query
 */
function getCacheKey(category: string, subcategory: string | null, limit: number, offset: number): string {
    const subcat = subcategory ? `:${subcategory}` : '';
    return `${CACHE_KEY_PREFIX}${category}${subcat}:${limit}:${offset}`;
}

/**
 * Valid category values (must match OpenAPI enum)
 */
const VALID_CATEGORIES = ['arrows', 'aws', 'azure', 'dev', 'emotions', 'essentials', 'gcp', 'icons', 'images', 'infra', 'social', 'tech'] as const;
type ValidCategory = typeof VALID_CATEGORIES[number];

function isValidCategory(category: string): category is ValidCategory {
    return VALID_CATEGORIES.includes(category as ValidCategory);
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ category: string }> }
) {
    try {
        const apiKey = config.icon.apiKey?.trim();
        const { category } = await params;

        // Validate category
        if (!isValidCategory(category)) {
            return NextResponse.json(
                { error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` },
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

        // Parse query parameters
        const searchParams = request.nextUrl.searchParams;
        const subcategory = searchParams.get('subcategory') || undefined;
        const limit = parseInt(searchParams.get('limit') || '100', 10);
        const offset = parseInt(searchParams.get('offset') || '0', 10);

        // Validate parameters
        if (limit < 1 || limit > 500) {
            return NextResponse.json(
                { error: 'Limit must be between 1 and 500' },
                { status: 400 }
            );
        }

        if (offset < 0) {
            return NextResponse.json(
                { error: 'Offset must be >= 0' },
                { status: 400 }
            );
        }

        // Check cache first
        const cache = getCache();
        const cacheKey = getCacheKey(category, subcategory || null, limit, offset);

        try {
            const cachedResult = await cache.get(cacheKey);
            if (cachedResult) {
                console.log(`💾 Cache hit for category icons: ${category} (offset: ${offset})`);
                return NextResponse.json(JSON.parse(cachedResult));
            }
        } catch (cacheError) {
            console.warn('⚠️ Cache read error, continuing with API call:', cacheError);
        }

        console.log(`🔍 Fetching icons for category: ${category}, subcategory: ${subcategory || 'all'}, limit: ${limit}, offset: ${offset}`);

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            // Use orval-generated client for type-safe API call
            const response = await getIconsByCategory(
                category,
                {
                    subcategory,
                    limit,
                    offset,
                },
                {
                    signal: controller.signal,
                }
            );

            clearTimeout(timeoutId);

            // Check response status
            if (response.status !== 200) {
                console.error(`❌ Category icons fetch failed: ${response.status}`);
                return NextResponse.json(
                    {
                        error: `Category icons fetch failed with status ${response.status}`,
                        details: response.data
                    },
                    { status: response.status }
                );
            }

            const categoryResult = response.data as CategoryFilterResult;
            console.log(`✅ Category icons fetch success: ${categoryResult.icons.length} icons found for "${category}" (total: ${categoryResult.total})`);

            // Cache the result (async, don't block response)
            cache.set(cacheKey, JSON.stringify(categoryResult), CACHE_TTL_SECONDS)
                .catch(err => console.error('Failed to cache category icons:', err));

            return NextResponse.json(categoryResult);
        } catch (fetchError) {
            clearTimeout(timeoutId);

            if (fetchError instanceof Error && fetchError.name === 'AbortError') {
                console.error(`⏱️ Category icons fetch timeout for "${category}"`);
                return NextResponse.json(
                    { error: 'Category icons fetch timeout' },
                    { status: 504 }
                );
            }

            throw fetchError;
        }
    } catch (error) {
        console.error('❌ Category icons API error:', error);
        return NextResponse.json(
            { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
