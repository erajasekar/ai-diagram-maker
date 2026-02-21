/**
 * IconCard component
 * Displays a single icon with hover and selection states
 */

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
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
  const iconSize = variant === 'default'
    ? ICON_PICKER_UI_CONFIG.ICON_SIZE_DEFAULT
    : ICON_PICKER_UI_CONFIG.ICON_SIZE_COMPACT;

  const displayName = formatIconName(icon.name);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => onClick(icon)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick(icon);
            }
          }}
          className={cn(
            'group relative flex flex-col items-center justify-between',
            'rounded-lg border-2 transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'aspect-square w-full',
            variant === 'default' && 'p-2',
            variant === 'compact' && 'p-1.5',
            'hover:border-primary/60 hover:bg-primary/5 hover:shadow-md',
            isSelected
              ? 'border-primary bg-primary/10 shadow-md'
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
                'group-hover:text-primary',
                isSelected && 'text-primary font-semibold'
              )}
            >
              {displayName}
            </p>
          </div>

          {/* Selected indicator */}
          {isSelected && (
            <div className="absolute top-1 right-1">
              <CheckCircle2 className="w-4 h-4 text-primary" />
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
