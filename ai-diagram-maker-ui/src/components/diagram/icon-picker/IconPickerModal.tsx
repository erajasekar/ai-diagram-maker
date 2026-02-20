/**
 * IconPickerModal component
 * Main modal for icon selection with search and category filtering
 * Renders as an inline side panel instead of a centered modal
 */

import React, { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { IconSearchInput } from './IconSearchInput';
import { CategorySelector } from './CategorySelector';
import { IconGrid } from './IconGrid';
import { useIconSearch } from '@/hooks/useIconSearch';

import type { IconPickerModalProps, Icon } from '@/lib/types/icon-picker.types';
import { formatIconName } from '@/lib/utils/icon-picker-utils';

/**
 * Extract icon name from URL for pre-filling search
 * @param iconUrl - The icon URL to extract name from
 * @returns Extracted icon name or empty string
 */
function extractIconNameFromUrl(iconUrl: string | null): string {
  if (!iconUrl) return '';

  try {
    // Decode URL to handle encoded characters
    const decoded = decodeURIComponent(iconUrl);

    // Get the last segment (filename)
    const segments = decoded.split('/');
    const filename = segments[segments.length - 1];

    // Remove .svg extension
    const nameWithoutExt = filename.replace(/\.svg$/i, '');

    // Replace hyphens and underscores with spaces
    const formatted = nameWithoutExt.replace(/[-_]/g, ' ');

    return formatted;
  } catch (error) {
    console.warn('Failed to extract icon name from URL:', error);
    return '';
  }
}

export function IconPickerModal({
  isOpen,
  onClose,
  onSelectIcon,
  currentIconUrl = null,
  nodeId = null,
}: IconPickerModalProps) {
  // Icon search and filtering logic (with pagination helpers)
  const {
    searchQuery,
    selectedCategory,
    categories,
    icons,
    isLoadingCategories,
    isLoadingIcons,
    setSearchQuery,
    setSelectedCategory,
    clearSearch,
    categoriesError,
    iconsError,
    hasMore,
    loadMore,
    isFetchingMore,
  } = useIconSearch({
    defaultCategory: null,
    debounceMs: 300,
    limit: 50, // page size; user can load more
  });

  // Pre-fill search query when modal opens with a current icon URL
  useEffect(() => {
    if (isOpen && currentIconUrl) {
      const iconName = extractIconNameFromUrl(currentIconUrl);
      if (iconName) {
        setSearchQuery(iconName);
      }
    }
  }, [isOpen, currentIconUrl, setSearchQuery]);

  // Handle icon selection
  const handleSelectIcon = (icon: Icon) => {
    onSelectIcon(icon.url);
  };

  // Handle category selection
  const handleCategorySelect = (categoryId: string | null) => {
    setSelectedCategory(categoryId);
  };

  // Error display
  const error = categoriesError || iconsError;

  // Show icons only when a category is selected or searching
  const showIcons = selectedCategory !== null || searchQuery.trim().length > 0;

  // Get current category name for breadcrumb
  const currentCategoryName = selectedCategory
    ? categories.find(c => c.id === selectedCategory)?.name
    : null;

  // Don't render if not open
  if (!isOpen) return null;

  return (
    <div className="border border-border bg-background flex flex-col shadow-2xl rounded-lg" style={{ width: '400px', height: '450px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <div>
          <h3 className="text-base font-semibold">Select Icon</h3>
          {nodeId && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {`for: ${nodeId}`}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search input */}
      <div className="px-4 py-2.5 border-b border-border">
        <IconSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={clearSearch}
          placeholder="Search icons..."
        />
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4">
          {/* Show categories when no category selected and no search */}
          {!showIcons ? (
            <>
              <div className="mb-4">
                <h3 className="text-md font-bold text-gray-800 mb-1">All Categories</h3>
                <p className="text-xs text-gray-500">Click on a category to browse icons</p>
              </div>
              <CategorySelector
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={handleCategorySelect}
                isLoading={isLoadingCategories}
              />
            </>
          ) : (
            <>
              {/* Breadcrumb */}
              <div className="flex items-center gap-2 mb-4 text-sm">
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    clearSearch();
                  }}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  All Categories
                </button>
                {currentCategoryName && (
                  <>
                    <span className="text-gray-400">/</span>
                    <span className="text-gray-700 font-medium capitalize">{currentCategoryName}</span>
                  </>
                )}
              </div>

              {/* Error state */}
              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <div>
                      <p className="text-sm font-medium text-red-800">Error loading icons</p>
                      <p className="text-sm text-red-600 mt-1">{error.message}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Icon grid */}
              <IconGrid
                icons={icons}
                selectedIconUrl={currentIconUrl}
                onSelectIcon={handleSelectIcon}
                isLoading={isLoadingIcons}
                emptyMessage={
                  searchQuery
                    ? `No icons found for "${searchQuery}"`
                    : selectedCategory
                      ? `No icons in ${selectedCategory} category`
                      : 'Select a category or search for icons'
                }
                hasMore={hasMore}
                onLoadMore={loadMore}
                isLoadingMore={isFetchingMore}
                onShowAll={() => {
                  setSelectedCategory(null);
                  clearSearch();
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Footer with current icon display */}
      <div className="px-6 py-4 border-t border-border bg-gray-50/50">
        <div className="text-sm text-gray-600">
          {currentIconUrl && (
            (() => {
              // Decode URL and format for display
              try {
                const decoded = decodeURIComponent(currentIconUrl);
                const segments = decoded.split('/');
                const last = segments[segments.length - 1].replace(/\.svg$/i, '');
                return (
                  <span>
                    Current: <span className="text-xs font-medium">{formatIconName(last)}</span>
                  </span>
                );
              } catch {
                return (
                  <span>
                    Current: <span className="text-xs font-medium">{currentIconUrl}</span>
                  </span>
                );
              }
            })()
          )}
        </div>
      </div>
    </div>
  );
}
