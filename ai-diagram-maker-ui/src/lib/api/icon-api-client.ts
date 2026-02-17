/**
 * Icon API client wrapper
 * Extends the auto-generated API client with additional functionality
 */

import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import type { Icon, Category, IconSearchFilters, IconSearchResponse } from '../types/icon-picker.types';

// Base API URL - should match the API server
const API_BASE_URL = process.env.NEXT_PUBLIC_ICON_SEARCH_SERVER_URL || process.env.ICON_SEARCH_SERVER_URL || 'http://localhost:3001';
const API_KEY = process.env.NEXT_PUBLIC_ICON_SEARCH_API_KEY || process.env.ICON_SEARCH_API_KEY || 'e2346949d99f49ca39f3388283932c63d2421d8697e86404a5312c6bbe2ca33a';

/**
 * Custom fetch with API key authentication
 */
async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      ...options?.headers,
    },
  });

  if (!response.ok) {
    // Try to get error details from response body
    let errorMessage = `${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.error) {
        errorMessage = errorData.error;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
      // Log full error details including validation errors
      console.error('API Error Details:', errorData);
      if (errorData.details?.errors) {
        console.error('Validation Errors:', errorData.details.errors);
      }
    } catch {
      // If response body is not JSON, use status text
    }
    throw new Error(`API error: ${errorMessage}`);
  }

  return response.json();
}

/**
 * Fetch all categories
 */
export async function fetchCategories(): Promise<Category[]> {
  const response = await apiFetch<{ categories: Category[]; total: number }>('/api/v1/categories');
  return response.categories;
}

/**
 * Fetch icons by category
 */
export async function fetchIconsByCategory(category: string, limit?: number, offset?: number): Promise<{ icons: Icon[]; total: number }> {
  const params: string[] = [];
  if (typeof limit === 'number') params.push(`limit=${Math.max(1, Math.floor(limit))}`);
  if (typeof offset === 'number') params.push(`offset=${Math.max(0, Math.floor(offset))}`);
  const q = params.length ? `?${params.join('&')}` : '';
  const response = await apiFetch<{ icons: Icon[]; total: number }>(`/api/v1/icons/category/${encodeURIComponent(category)}${q}`);
  return { icons: response.icons, total: response.total };
}

/**
 * Search icons
 */
export async function searchIcons(filters: IconSearchFilters): Promise<IconSearchResponse> {
  // Search endpoint requires at least a query string
  if (!filters.query || filters.query.trim().length === 0) {
    // If no query, return empty results instead of making an invalid API call
    return { icons: [], total: 0 };
  }

  // Search endpoint uses POST with JSON body
  const body: any = {
    query: filters.query.trim(), // API requires non-empty query
  };

  if (filters.categories?.length) body.category = filters.categories[0]; // API accepts single category
  if (filters.source && filters.source !== 'all') body.source = filters.source;
  // Ensure limit is within API constraints (1-100)
  if (filters.limit) body.limit = Math.min(Math.max(1, filters.limit), 100);

  const response = await apiFetch<{ icons: Icon[]; total: number; query?: string; took?: number }>('/api/v1/icons/search', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    icons: response.icons,
    total: response.total,
  };
}

/**
 * React Query hook for categories
 */
export function useCategories() {
  return useQuery({
    queryKey: ['icon-categories'],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });
}

/**
 * React Query hook for icons by category
 */
export function useIconsByCategory(category: string | null, enabled = true, pageSize = 50) {
  return useInfiniteQuery<any, any, any, any>({
    queryKey: ['icons-by-category', category, pageSize],
    queryFn: async ({ pageParam = 0 }) => {
      if (!category) return { icons: [], total: 0 };
      return fetchIconsByCategory(category, pageSize, pageParam as number);
    },
    initialPageParam: 0,
    enabled: enabled && !!category,
    getNextPageParam: (lastPage: any, pages: any[]) => {
      const fetched = pages.reduce((sum: number, p: any) => sum + (p.icons?.length || 0), 0);
      if ((lastPage.total || 0) > fetched) {
        return fetched; // next offset
      }
      return undefined;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * React Query hook for icon search
 */
export function useIconSearch(filters: IconSearchFilters, enabled = true) {
  return useQuery({
    queryKey: ['icon-search', filters],
    queryFn: () => searchIcons(filters),
    // Only enable if there's a valid search query (at least 1 character)
    enabled: enabled && !!filters.query && filters.query.trim().length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Prefetch categories for faster initial load
 */
export function prefetchCategories(queryClient: any) {
  return queryClient.prefetchQuery({
    queryKey: ['icon-categories'],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Prefetch icons for a specific category
 */
export function prefetchIconsByCategory(queryClient: any, category: string) {
  return queryClient.prefetchQuery({
    queryKey: ['icons-by-category', category],
    queryFn: () => fetchIconsByCategory(category),
    staleTime: 5 * 60 * 1000,
  });
}
