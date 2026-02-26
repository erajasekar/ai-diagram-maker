/**
 * IconGrid component
 * Displays a grid of icon cards with loading and empty states
 */

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { IconCard } from './IconCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import type { IconGridProps } from '@/lib/types/icon-picker.types';
import { ICON_PICKER_UI_CONFIG } from '@/lib/constants/icon-picker-constants';
import { normalizeIconUrlForCompare } from '@/lib/utils/icon-picker-utils';

export const IconGrid = React.memo(function IconGrid({
  icons,
  selectedIconUrl = null,
  onSelectIcon,
  isLoading = false,
  emptyMessage = 'No icons found',
  hasMore = false,
  onLoadMore,
  isLoadingMore = false,
  onShowAll,
}: IconGridProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const normalizedSelectedIconUrl = normalizeIconUrlForCompare(selectedIconUrl);

  useEffect(() => {
    if (!hasMore || !onLoadMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          onLoadMore();
        }
      });
    }, { rootMargin: ICON_PICKER_UI_CONFIG.SCROLL_ROOT_MARGIN });

    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, onLoadMore]);
  // Loading state
  if (isLoading) {
    return (
      <div className={cn('grid gap-3 p-4', ICON_PICKER_UI_CONFIG.SKELETON_GRID_COLUMNS)}>
        {Array.from({ length: ICON_PICKER_UI_CONFIG.SKELETON_ICON_COUNT }).map((_, index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <Skeleton className="w-12 h-12 rounded-lg" />
            <Skeleton className="w-16 h-3 rounded" />
          </div>
        ))}
      </div>
    );
  }

  // Empty state
  if (icons.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <svg
          className="w-16 h-16 text-muted-foreground/40 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="text-muted-foreground font-medium">{emptyMessage}</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Try adjusting your search or filters
        </p>
      </div>
    );
  }

  // Grid of icons
  return (
    <div className="p-4">
      <div className={cn('grid gap-3', ICON_PICKER_UI_CONFIG.GRID_COLUMNS)}>
        {icons.map((icon) => (
          <IconCard
            key={`${icon.source}-${icon.id}`}
            icon={icon}
            isSelected={normalizedSelectedIconUrl === normalizeIconUrlForCompare(icon.url)}
            onClick={onSelectIcon}
            variant="default"
          />
        ))}
      </div>

      {/* Show all button */}
      {onShowAll && (
        <div className="mt-4 text-center">
          <Button
            variant="link"
            size="sm"
            onClick={onShowAll}
            className="text-sm font-medium"
          >
            Show all
          </Button>
        </div>
      )}
      {/* Infinite scroll sentinel */}
      <div className="h-1" />
      <div ref={sentinelRef} />
      {isLoadingMore && (
        <div className="flex justify-center mt-4">
          <div className="animate-spin w-6 h-6 border-2 border-primary rounded-full border-t-transparent" />
        </div>
      )}
    </div>
  );
});
