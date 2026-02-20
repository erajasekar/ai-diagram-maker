/**
 * Categories API Route - Proxies requests to the icon categories endpoint
 * Uses Orval-generated client for type-safe API calls
 */

import { NextResponse } from 'next/server';
import { listCategories } from '@/lib/api/icon-api/icons/icons';
import type { CategoryListResult } from '@/lib/api/icon-api/models';
import { getCache } from '@/lib/cache/cache-factory';
import { config } from '@/lib/config';

const TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours (categories don't change often)
const CACHE_KEY = 'icon:categories:list';

export async function GET() {
    try {
        const apiKey = config.icon.apiKey?.trim();

        if (!apiKey) {
            console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
            return NextResponse.json(
                { error: 'Icon API key not configured' },
                { status: 500 }
            );
        }

        // Check cache first
        const cache = getCache();

        try {
            const cachedResult = await cache.get(CACHE_KEY);
            if (cachedResult) {
                console.log('💾 Cache hit for icon categories');
                return NextResponse.json(JSON.parse(cachedResult));
            }
        } catch (cacheError) {
            console.warn('⚠️ Cache read error, continuing with API call:', cacheError);
        }

        console.log('🔍 Fetching icon categories...');

        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

        try {
            // Use orval-generated client for type-safe API call
            const response = await listCategories({
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            // Check response status
            if (response.status !== 200) {
                console.error(`❌ Categories fetch failed: ${response.status}`);
                return NextResponse.json(
                    {
                        error: `Categories fetch failed with status ${response.status}`,
                        details: response.data
                    },
                    { status: response.status }
                );
            }

            const categoryResult = response.data as CategoryListResult;
            console.log(`✅ Categories fetch success: ${categoryResult.categories.length} categories found`);

            // Cache the result (async, don't block response)
            cache.set(CACHE_KEY, JSON.stringify(categoryResult), CACHE_TTL_SECONDS)
                .catch(err => console.error('Failed to cache categories:', err));

            return NextResponse.json(categoryResult);
        } catch (fetchError) {
            clearTimeout(timeoutId);

            if (fetchError instanceof Error && fetchError.name === 'AbortError') {
                console.error('⏱️ Categories fetch timeout');
                return NextResponse.json(
                    { error: 'Categories fetch timeout' },
                    { status: 504 }
                );
            }

            throw fetchError;
        }
    } catch (error) {
        console.error('❌ Categories API error:', error);
        return NextResponse.json(
            { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
