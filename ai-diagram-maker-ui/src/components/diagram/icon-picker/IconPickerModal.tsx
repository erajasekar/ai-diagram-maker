/**
 * IconPickerModal component
 * Main modal for icon selection with search and category filtering
 * Renders as an inline side panel instead of a centered modal
 */

import React, { useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { IconSearchInput } from './IconSearchInput';
import { CategorySelector } from './CategorySelector';
import { IconGrid } from './IconGrid';
import { useIconSearch } from '@/hooks/useIconSearch';
import { cn } from '@/lib/utils';
import type { IconPickerModalProps, Icon } from '@/lib/types/icon-picker.types';
import {
  extractIconNameFromUrl,
  formatIconUrlForDisplay
} from '@/lib/utils/icon-picker-utils';
import {
  ICON_PICKER_UI_CONFIG,
  ICON_API_CONFIG
} from '@/lib/constants/icon-picker-constants';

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
    debounceMs: ICON_PICKER_UI_CONFIG.SEARCH_DEBOUNCE_MS,
    limit: ICON_API_CONFIG.PAGE_SIZE,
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
  const handleSelectIcon = useCallback((icon: Icon) => {
    onSelectIcon(icon.url);
  }, [onSelectIcon]);

  // Handle category selection
  const handleCategorySelect = useCallback((categoryId: string | null) => {
    setSelectedCategory(categoryId);
  }, [setSelectedCategory]);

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
    <div className={cn(
      'border border-border bg-background flex flex-col shadow-2xl rounded-lg',
      ICON_PICKER_UI_CONFIG.MODAL_WIDTH,
      ICON_PICKER_UI_CONFIG.MODAL_HEIGHT
    )}>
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
                <h3 className="text-md font-bold text-foreground mb-1">All Categories</h3>
                <p className="text-xs text-muted-foreground">Click on a category to browse icons</p>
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
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  All Categories
                </button>
                {currentCategoryName && (
                  <>
                    <span className="text-muted-foreground">/</span>
                    <span className="text-foreground font-medium capitalize">{currentCategoryName}</span>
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
      <div className="px-6 py-4 border-t border-border bg-muted/30">
        <div className="text-sm text-muted-foreground">
          {currentIconUrl && (
            <span>
              Current: <span className="text-xs font-medium text-foreground">{formatIconUrlForDisplay(currentIconUrl)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
