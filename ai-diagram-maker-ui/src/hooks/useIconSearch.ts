/**
 * useIconSearch hook
 * Manages icon search and category filtering logic
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import type {
  UseIconSearchReturn,
  Icon,
  Category,
  IconSearchFilters,
} from '@/lib/types/icon-picker.types';
import {
  useListCategories,
  getIconsByCategory,
  getGetIconsByCategoryQueryKey,
  searchIcons,
} from '@/lib/api/icon-api/icons/icons';
import type { MinimalIcon } from '@/lib/api/icon-api/models/minimalIcon';
import type { Category as ApiCategory } from '@/lib/api/icon-api/models/category';
import type { Icon as ApiIcon } from '@/lib/api/icon-api/models/icon';
import {
  ICON_API_CONFIG,
  ICON_CACHE_CONFIG,
  ICON_PICKER_UI_CONFIG
} from '@/lib/constants/icon-picker-constants';

/**
 * Convert API Category to UI Category
 */
function convertCategory(apiCategory: ApiCategory): Category {
  return {
    id: apiCategory.id,
    name: apiCategory.name,
    iconCount: apiCategory.iconCount,
  };
}

/**
 * Convert API Icon to UI Icon (for search results)
 */
function convertApiIconToIcon(apiIcon: ApiIcon): Icon {
  return {
    id: apiIcon.id,
    name: apiIcon.name,
    url: apiIcon.url,
    categories: [apiIcon.category],
    source: apiIcon.storageSource === 'terrastruct' ? 'terrastruct' : 'local',
    tags: apiIcon.subcategory ? [apiIcon.subcategory] : [],
  };
}

/**
 * Convert MinimalIcon to Icon (used by UI)
 * MinimalIcon lacks id, keywords, category, etc. so we generate minimal Icon structure
 */
function convertMinimalIconToIcon(minimalIcon: MinimalIcon, categoryId?: string): Icon {
  // Derive a stable, collision-safe ID from the URL filename (not just the name).
  // Two icons can share the same display name in different categories/sources,
  // so the URL-based slug is the only reliably unique identifier available.
  const urlSlug = minimalIcon.url.split('/').pop()?.replace(/\.svg$/i, '') ?? '';
  const id = urlSlug || minimalIcon.name.toLowerCase().replace(/\s+/g, '-');

  return {
    id,
    name: minimalIcon.name,
    url: minimalIcon.url,
    categories: categoryId ? [categoryId] : [],
    source: minimalIcon.storageSource === 'terrastruct' ? 'terrastruct' : 'local',
    tags: minimalIcon.subcategory ? [minimalIcon.subcategory] : [],
  };
}

interface UseIconSearchOptions {
  /**
   * Default category to select on mount
   */
  defaultCategory?: string | null;

  /**
   * Debounce delay for search in milliseconds
   */
  debounceMs?: number;

  /**
   * Maximum number of icons to fetch
   */
  limit?: number;
}

/**
 * Hook for managing icon search and category filtering
 */
export function useIconSearch(options: UseIconSearchOptions = {}): UseIconSearchReturn {
  const {
    defaultCategory = null,
    debounceMs = ICON_PICKER_UI_CONFIG.SEARCH_DEBOUNCE_MS,
    limit = ICON_API_CONFIG.DEFAULT_LIMIT,
  } = options;

  // State
  const [searchQuery, setSearchQueryState] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(defaultCategory);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [searchQuery, debounceMs]);

  // Fetch categories using auto-generated hook with long staleTime since categories rarely change
  const {
    data: categoriesResponse,
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useListCategories({
    query: {
      staleTime: ICON_CACHE_CONFIG.CATEGORIES_TTL_SECONDS * 1000,
      gcTime: ICON_CACHE_CONFIG.CATEGORIES_TTL_SECONDS * 1000,
    },
  });

  // Convert API categories to UI categories
  const categories: Category[] = useMemo(() => {
    if (!categoriesResponse || categoriesResponse.status !== 200) return [];
    return categoriesResponse.data.categories.map(convertCategory);
  }, [categoriesResponse]);

  // Determine if we should use search or category fetch
  const shouldSearch = debouncedQuery.trim().length > 0;
  const shouldFetchByCategory = !shouldSearch && selectedCategory !== null;

  // Search query — cache results for 7 days since icon data rarely changes
  const {
    data: searchResponse,
    isLoading: isSearching,
    error: searchError,
  } = useQuery({
    queryKey: ['searchIcons', debouncedQuery, selectedCategory, limit],
    queryFn: () => searchIcons({
      query: debouncedQuery,
      ...(selectedCategory !== null && { category: selectedCategory as any }),
      limit,
    }),
    enabled: shouldSearch,
    staleTime: ICON_CACHE_CONFIG.ICONS_TTL_SECONDS * 1000,
    gcTime: ICON_CACHE_CONFIG.ICONS_TTL_SECONDS * 1000,
  });

  // Category fetch using infinite query for pagination — cache for 7 days since icon data rarely changes
  const {
    data: categoryData,
    isLoading: isLoadingCategoryIcons,
    error: categoryError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: getGetIconsByCategoryQueryKey(selectedCategory as any, { limit }),
    queryFn: ({ pageParam = 0 }) =>
      getIconsByCategory(selectedCategory as any, {
        limit,
        offset: pageParam
      }),
    enabled: shouldFetchByCategory,
    getNextPageParam: (lastPage) => {
      if (lastPage.status !== 200) return undefined;
      const { total, offset, limit: pageLimit } = lastPage.data;
      const nextOffset = offset + pageLimit;
      return nextOffset < total ? nextOffset : undefined;
    },
    initialPageParam: 0,
    staleTime: ICON_CACHE_CONFIG.ICONS_TTL_SECONDS * 1000,
    gcTime: ICON_CACHE_CONFIG.ICONS_TTL_SECONDS * 1000,
  });

  const isFetchingMore = isFetchingNextPage;

  // Convert category icons from MinimalIcon[] to Icon[]
  const categoryIconsArray = useMemo(() => {
    if (!categoryData || !categoryData.pages) return [];
    return categoryData.pages.flatMap((page: any) => {
      if (page.status !== 200) return [];
      return page.data.icons.map((icon: MinimalIcon) =>
        convertMinimalIconToIcon(icon, selectedCategory || undefined)
      );
    });
  }, [categoryData, selectedCategory]);

  const categoryTotal = useMemo(() => {
    if (!categoryData || !categoryData.pages || categoryData.pages.length === 0) return 0;
    const firstPage = categoryData.pages[0] as any;
    return firstPage.status === 200 ? firstPage.data.total : 0;
  }, [categoryData]);

  // Determine which icons to display
  const icons: Icon[] = useMemo(() => {
    let iconsToDisplay: Icon[] = [];

    if (shouldSearch) {
      if (!searchResponse || searchResponse.status !== 200) return [];
      // Convert API Icons to UI Icons
      iconsToDisplay = searchResponse.data.icons.map(convertApiIconToIcon);
    } else if (shouldFetchByCategory) {
      iconsToDisplay = categoryIconsArray;
    }

    // Deduplicate icons by URL (same icon from multiple sources or pagination overlap)
    const uniqueIcons = new Map<string, Icon>();
    iconsToDisplay.forEach(icon => {
      const key = `${icon.source}-${icon.id}`;
      if (!uniqueIcons.has(key)) {
        uniqueIcons.set(key, icon);
      }
    });

    return Array.from(uniqueIcons.values());
  }, [shouldSearch, shouldFetchByCategory, searchResponse, categoryIconsArray]);

  // Determine loading state
  const isLoadingIcons = shouldSearch ? isSearching : isLoadingCategoryIcons;

  // Determine error state
  const iconsError = shouldSearch ? searchError : categoryError;

  // Actions
  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQueryState('');
    setDebouncedQuery('');
  }, []);

  const resetState = useCallback(() => {
    setSearchQueryState('');
    setDebouncedQuery('');
    setSelectedCategory(null);
  }, []);

  const handleSetSelectedCategory = useCallback((categoryId: string | null) => {
    setSelectedCategory(categoryId);
  }, []);

  const loadMore = useCallback(() => {
    fetchNextPage();
  }, [fetchNextPage]);

  const hasMore = useMemo(() => {
    if (shouldSearch) {
      if (!searchResponse || searchResponse.status !== 200) return false;
      return searchResponse.data.total > searchResponse.data.icons.length;
    }
    if (shouldFetchByCategory) {
      return Boolean(hasNextPage);
    }
    return false;
  }, [shouldSearch, shouldFetchByCategory, searchResponse, hasNextPage]);

  return {
    // State
    searchQuery,
    selectedCategory,
    categories,
    icons,

    // Loading states
    isLoadingCategories,
    isLoadingIcons,
    isSearching,

    // Actions
    setSearchQuery,
    setSelectedCategory: handleSetSelectedCategory,
    clearSearch,
    resetState,
    // Pagination helpers
    hasMore,
    loadMore,
    isFetchingMore,

    // Error states
    categoriesError: categoriesError as Error | null,
    iconsError: iconsError as Error | null,
  };
}
