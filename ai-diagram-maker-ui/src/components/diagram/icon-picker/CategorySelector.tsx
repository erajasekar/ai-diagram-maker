/**
 * CategorySelector component
 * Displays category list vertically for filtering icons
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import type { CategorySelectorProps } from '@/lib/types/icon-picker.types';
import { ICON_PICKER_UI_CONFIG } from '@/lib/constants/icon-picker-constants';

export const CategorySelector = React.memo(function CategorySelector({
  categories,
  selectedCategory,
  onSelectCategory,
  isLoading = false,
}: CategorySelectorProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-1">
        {Array.from({ length: ICON_PICKER_UI_CONFIG.SKELETON_CATEGORY_COUNT }).map((_, index) => (
          <Skeleton key={index} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  // Empty state
  if (categories.length === 0) {
    return (
      <div className="text-center py-4 text-sm text-gray-400">
        No categories available
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* Removed the 'All Categories' entry per product request. Only
          actual categories are shown below. */}

      {/* Category buttons */}
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelectCategory(category.id)}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            selectedCategory === category.id
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-l-4 border-blue-600 dark:border-blue-400'
              : 'text-foreground hover:bg-accent'
          )}
          title={category.description}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
          <div className="flex-1 text-left">
            <div className="font-semibold capitalize">{category.name}</div>
            {category.iconCount !== undefined && (
              <div className="text-xs opacity-70">{category.iconCount} icons available</div>
            )}
          </div>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      ))}
    </div>
  );
});
