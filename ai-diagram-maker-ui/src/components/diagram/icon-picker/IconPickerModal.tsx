/**
 * IconPickerModal component
 * Main modal for icon selection with search and category filtering
 * Renders as an inline side panel instead of a centered modal
 */

import React, { useCallback, useEffect } from 'react';
import { X, AlertCircle, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { extractNodeInfo } from '@/lib/services/icon-shape-optimizer';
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
  d2Code,
}: IconPickerModalProps) {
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
    resetState,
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

  // Reset state and pre-fill search query when modal opens
  useEffect(() => {
    if (isOpen) {
      // Always reset to "All Categories" view when modal opens
      resetState();

      // Pre-fill search query with current icon name if available
      if (currentIconUrl) {
        const iconName = extractIconNameFromUrl(currentIconUrl);
        if (iconName) {
          setSearchQuery(iconName);
        }
      } else if (nodeId && d2Code) {
        // If no icon but we have a node ID, extract the node label
        const { label: nodeLabel } = extractNodeInfo(d2Code, nodeId);
        if (nodeLabel) {
          setSearchQuery(nodeLabel);
        }
      }
    }
  }, [isOpen, currentIconUrl, nodeId, d2Code, setSearchQuery, resetState]);

  const handleSelectIcon = useCallback((icon: Icon) => {
    onSelectIcon(icon.url);
  }, [onSelectIcon]);

  const handleShowAll = useCallback(() => {
    setSelectedCategory(null);
    clearSearch();
  }, [setSelectedCategory, clearSearch]);

  const error = categoriesError || iconsError;

  // Show icons only when a category is selected or searching
  const showIcons = selectedCategory !== null || searchQuery.trim().length > 0;

  // Get current category name for breadcrumb
  const currentCategoryName = selectedCategory
    ? categories.find(c => c.id === selectedCategory)?.name
    : null;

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
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </Button>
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
                onSelectCategory={setSelectedCategory}
                isLoading={isLoadingCategories}
              />
            </>
          ) : (
            <>
              {/* Breadcrumb */}
              <div className="flex items-center gap-1 mb-4 text-sm">
                <Button
                  variant="link"
                  size="sm"
                  onClick={handleShowAll}
                  className="p-0 h-auto text-muted-foreground hover:text-foreground font-normal"
                >
                  All Categories
                </Button>
                {currentCategoryName && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-foreground font-medium capitalize">{currentCategoryName}</span>
                  </>
                )}
              </div>

              {/* Error state */}
              {error && (
                <div className="mb-4 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-destructive">Error loading icons</p>
                      <p className="text-sm text-destructive/80 mt-1">{error.message}</p>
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
                onShowAll={handleShowAll}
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
