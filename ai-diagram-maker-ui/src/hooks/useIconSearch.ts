/**
 * useIconSearch hook
 * Manages icon search and category filtering logic
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import type {
  UseIconSearchReturn,
  Icon,
  Category,
  IconSearchFilters,
} from '@/lib/types/icon-picker.types';
import {
  useCategories,
  useIconsByCategory,
  useIconSearch as useIconSearchQuery,
} from '@/lib/api/icon-api-client';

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
    debounceMs = 300,
    limit = 100, // API max limit is 100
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

  // Fetch categories
  const {
    data: categories = [],
    isLoading: isLoadingCategories,
    error: categoriesError,
  } = useCategories();

  // Determine if we should use search or category fetch
  const shouldSearch = debouncedQuery.trim().length > 0;
  const shouldFetchByCategory = !shouldSearch && selectedCategory !== null;

  // Search filters
  const searchFilters: IconSearchFilters = useMemo(() => ({
    query: debouncedQuery || undefined,
    categories: selectedCategory ? [selectedCategory] : undefined,
    limit,
  }), [debouncedQuery, selectedCategory, limit]);

  // Search query
  const {
    data: searchData,
    isLoading: isSearching,
    error: searchError,
  } = useIconSearchQuery(searchFilters, shouldSearch);

  // Category fetch query
  const {
    data: categoryIcons = [],
    isLoading: isLoadingCategoryIcons,
    error: categoryError,
  } = useIconsByCategory(selectedCategory, shouldFetchByCategory);

  // Determine which icons to display
  const icons: Icon[] = useMemo(() => {
    if (shouldSearch) {
      return searchData?.icons || [];
    }
    if (shouldFetchByCategory) {
      return categoryIcons;
    }
    return [];
  }, [shouldSearch, shouldFetchByCategory, searchData, categoryIcons]);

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

  const handleSetSelectedCategory = useCallback((categoryId: string | null) => {
    setSelectedCategory(categoryId);
    // Optionally clear search when changing category
    // clearSearch();
  }, []);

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
    
    // Error states
    categoriesError: categoriesError as Error | null,
    iconsError: iconsError as Error | null,
  };
}
