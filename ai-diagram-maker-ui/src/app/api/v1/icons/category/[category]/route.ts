/**
 * Category Icons API Route - Proxies requests to get icons by category
 * Uses Orval-generated client for type-safe API calls
 * Supports pagination via limit and offset query parameters
 */

import { NextRequest, NextResponse } from 'next/server';
import { getIconsByCategory } from '@/lib/api/icon-api/icons/icons';
import type { CategoryFilterResult } from '@/lib/api/icon-api/models';
import {
    ICON_CACHE_CONFIG,
    VALID_ICON_CATEGORIES,
    type ValidIconCategory
} from '@/lib/constants/icon-picker-constants';
import {
    validateIconApiKey,
    tryGetFromCache,
    saveToCache,
    executeWithTimeout,
    createErrorResponse,
    validatePaginationParams,
} from '@/lib/utils/icon-api-helper';

/**
 * Generate cache key for a category query
 */
function getCacheKey(
    category: string,
    subcategory: string | null,
    limit: number,
    offset: number
): string {
    const subcat = subcategory ? `:${subcategory}` : '';
    return `${ICON_CACHE_CONFIG.CATEGORY_PREFIX}${category}${subcat}:${limit}:${offset}`;
}

/**
 * Check if category is valid
 */
function isValidCategory(category: string): category is ValidIconCategory {
    return VALID_ICON_CATEGORIES.includes(category as ValidIconCategory);
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ category: string }> }
) {
    try {
        const { category } = await params;

        // Validate category
        if (!isValidCategory(category)) {
            return NextResponse.json(
                { error: `Invalid category. Must be one of: ${VALID_ICON_CATEGORIES.join(', ')}` },
                { status: 400 }
            );
        }

        // Validate API key
        const apiKeyOrError = validateIconApiKey();
        if (apiKeyOrError instanceof NextResponse) {
            return apiKeyOrError;
        }

        // Parse query parameters
        const searchParams = request.nextUrl.searchParams;
        const subcategory = searchParams.get('subcategory') || undefined;
        const limit = parseInt(searchParams.get('limit') || '100', 10);
        const offset = parseInt(searchParams.get('offset') || '0', 10);

        // Validate pagination parameters
        const validationError = validatePaginationParams(limit, offset);
        if (validationError) {
            return validationError;
        }

        // Check cache first
        const cacheKey = getCacheKey(category, subcategory || null, limit, offset);
        const cachedResult = await tryGetFromCache<CategoryFilterResult>(cacheKey);
        if (cachedResult) {
            return NextResponse.json(cachedResult);
        }

        console.log(
            `🔍 Fetching icons for category: ${category}, subcategory: ${subcategory || 'all'}, limit: ${limit}, offset: ${offset}`
        );

        // Execute API call with timeout
        const response = await executeWithTimeout((signal) =>
            getIconsByCategory(
                category,
                {
                    subcategory,
                    limit,
                    offset,
                },
                { signal }
            )
        );

        // Check response status
        if (response.status !== 200) {
            console.error(`❌ Category icons fetch failed: ${response.status}`);
            return NextResponse.json(
                {
                    error: `Category icons fetch failed with status ${response.status}`,
                    details: response.data,
                },
                { status: response.status }
            );
        }

        const categoryResult = response.data as CategoryFilterResult;
        console.log(
            `✅ Category icons fetch success: ${categoryResult.icons.length} icons found for "${category}" (total: ${categoryResult.total})`
        );

        // Cache the result (async, don't block response)
        saveToCache(cacheKey, categoryResult, ICON_CACHE_CONFIG.ICONS_TTL_SECONDS);

        return NextResponse.json(categoryResult);
    } catch (error) {
        if (error instanceof Error && error.message === 'Request timeout') {
            console.error('⏱️ Category icons fetch timeout');
            return NextResponse.json({ error: 'Category icons fetch timeout' }, { status: 504 });
        }

        return createErrorResponse(error, 'Category icons API error');
    }
}
