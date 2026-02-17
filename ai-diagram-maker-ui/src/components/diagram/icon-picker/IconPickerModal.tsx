/**
 * IconPickerModal component
 * Main modal for icon selection with search and category filtering
 */

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { IconSearchInput } from './IconSearchInput';
import { CategorySelector } from './CategorySelector';
import { IconGrid } from './IconGrid';
import { useIconSearch } from '@/hooks/useIconSearch';

import type { IconPickerModalProps, Icon } from '@/lib/types/icon-picker.types';
import { formatIconName } from '@/lib/utils/icon-picker-utils';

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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[70vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle>Select Icon</DialogTitle>
          <DialogDescription>
            {nodeId
              ? `Choose an icon for node: ${nodeId}`
              : 'Choose an icon for your diagram element'}
          </DialogDescription>
        </DialogHeader>

        {/* Search input */}
        <div className="px-6 pb-4">
          <IconSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={clearSearch}
            placeholder="Search icons..."
          />
        </div>

        {/* Main content area */}
        <div className="flex-1 overflow-y-auto border-t border-gray-200">
          <div className="p-6">
            {/* Show categories when no category selected and no search */}
            {!showIcons ? (
              <>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">All Categories</h3>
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
                    className="text-gray-500 hover:text-gray-700"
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
                />
              </>
            )}
          </div>
        </div>

        {/* Footer with actions */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-gray-200 bg-gray-50">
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
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
