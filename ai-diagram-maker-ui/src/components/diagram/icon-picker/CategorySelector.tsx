/**
 * CategorySelector component
 * Displays category list vertically for filtering icons
 */

import React from 'react';
import { Folder, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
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
      <div className="text-center py-4 text-sm text-muted-foreground">
        No categories available
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {categories.map((category) => (
        <Button
          key={category.id}
          type="button"
          variant="ghost"
          onClick={() => onSelectCategory(category.id)}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 h-auto rounded-lg text-sm font-medium justify-start',
            'transition-all duration-200',
            selectedCategory === category.id
              ? 'bg-primary/10 text-primary border-l-4 border-primary'
              : 'text-foreground hover:bg-accent border-l-4 border-transparent'
          )}
          title={category.description}
        >
          <Folder className="w-5 h-5 shrink-0" />
          <div className="flex-1 text-left">
            <div className="font-semibold capitalize">{category.name}</div>
            {category.iconCount !== undefined && (
              <div className="text-xs opacity-70">{category.iconCount} icons available</div>
            )}
          </div>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </Button>
      ))}
    </div>
  );
});
