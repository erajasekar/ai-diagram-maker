/**
 * IconCard component
 * Displays a single icon with hover and selection states
 */

import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { formatIconName } from '@/lib/utils/icon-picker-utils';
import type { IconCardProps } from '@/lib/types/icon-picker.types';
import { ICON_PICKER_UI_CONFIG } from '@/lib/constants/icon-picker-constants';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export const IconCard = React.memo(function IconCard({
  icon,
  isSelected = false,
  onClick,
  variant = 'default',
}: IconCardProps) {
  const handleClick = () => {
    onClick(icon);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(icon);
    }
  };

  const iconSize = variant === 'default'
    ? ICON_PICKER_UI_CONFIG.ICON_SIZE_DEFAULT
    : ICON_PICKER_UI_CONFIG.ICON_SIZE_COMPACT;

  const displayName = formatIconName(icon.name);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cn(
            'group relative flex flex-col items-center justify-between',
            'rounded-lg border-2 transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            'aspect-square w-full',
            variant === 'default' && 'p-2',
            variant === 'compact' && 'p-1.5',
            'hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:shadow-md',
            isSelected
              ? 'border-blue-600 bg-blue-100 dark:bg-blue-900/40 shadow-md'
              : 'border-border bg-card',
            'cursor-pointer'
          )}
          aria-label={`Select ${icon.name} icon`}
          aria-pressed={isSelected}
        >
          {/* Icon image */}
          <div
            className={cn(
              'relative flex items-center justify-center flex-1',
              'transition-transform duration-200',
              'group-hover:scale-110',
              'w-full'
            )}
          >
            <Image
              src={icon.url}
              alt={icon.name}
              width={iconSize}
              height={iconSize}
              className="object-contain"
              unoptimized
            />
          </div>

          {/* Icon name */}
          <div
            className={cn(
              'text-center w-full mt-1',
              variant === 'default' && 'text-[10px]',
              variant === 'compact' && 'text-[9px]'
            )}
          >
            <p
              className={cn(
                'font-medium text-foreground truncate px-0.5 leading-tight',
                'group-hover:text-blue-600 dark:group-hover:text-blue-400',
                isSelected && 'text-blue-600 dark:text-blue-400 font-semibold'
              )}
            >
              {displayName}
            </p>
          </div>

          {/* Selected indicator */}
          {isSelected && (
            <div className="absolute top-1 right-1">
              <svg
                className="w-5 h-5 text-blue-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">
        {displayName}
      </TooltipContent>
    </Tooltip>
  );
});
