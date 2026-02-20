/**
 * Categories API Route - Proxies requests to the icon categories endpoint
 * Uses Orval-generated client for type-safe API calls
 */

import { NextResponse } from 'next/server';
import { listCategories } from '@/lib/api/icon-api/icons/icons';
import type { CategoryListResult } from '@/lib/api/icon-api/models';
import { ICON_CACHE_CONFIG } from '@/lib/constants/icon-picker-constants';
import {
    validateIconApiKey,
    tryGetFromCache,
    saveToCache,
    executeWithTimeout,
    createErrorResponse,
} from '@/lib/utils/icon-api-helper';

export async function GET() {
    try {
        // Validate API key
        const apiKeyOrError = validateIconApiKey();
        if (apiKeyOrError instanceof NextResponse) {
            return apiKeyOrError;
        }

        // Check cache first
        const cachedResult = await tryGetFromCache<CategoryListResult>(
            ICON_CACHE_CONFIG.CATEGORIES_KEY
        );
        if (cachedResult) {
            return NextResponse.json(cachedResult);
        }

        console.log('🔍 Fetching icon categories...');

        // Execute API call with timeout
        const response = await executeWithTimeout((signal) =>
            listCategories({ signal })
        );

        // Check response status
        if (response.status !== 200) {
            console.error(`❌ Categories fetch failed: ${response.status}`);
            return NextResponse.json(
                {
                    error: `Categories fetch failed with status ${response.status}`,
                    details: response.data,
                },
                { status: response.status }
            );
        }

        const categoryResult = response.data as CategoryListResult;
        console.log(
            `✅ Categories fetch success: ${categoryResult.categories.length} categories found`
        );

        // Cache the result (async, don't block response)
        saveToCache(
            ICON_CACHE_CONFIG.CATEGORIES_KEY,
            categoryResult,
            ICON_CACHE_CONFIG.CATEGORIES_TTL_SECONDS
        );

        return NextResponse.json(categoryResult);
    } catch (error) {
        if (error instanceof Error && error.message === 'Request timeout') {
            console.error('⏱️ Categories fetch timeout');
            return NextResponse.json({ error: 'Categories fetch timeout' }, { status: 504 });
        }

        return createErrorResponse(error, 'Categories API error');
    }
}
