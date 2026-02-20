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

export function IconCard({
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

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        // Base styles - Square aspect ratio
        'group relative flex flex-col items-center justify-between',
        'rounded-lg border-2 transition-all duration-200',
        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
        
        // Square dimensions
        'aspect-square w-full',
        
        // Variant: default
        variant === 'default' && 'p-2',
        
        // Variant: compact
        variant === 'compact' && 'p-1.5',
        
        // Hover state
        'hover:border-blue-400 hover:bg-blue-50 hover:shadow-md',
        
        // Selected state
        isSelected
          ? 'border-blue-600 bg-blue-100 shadow-md'
          : 'border-gray-200 bg-white',
        
        // Cursor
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
          unoptimized // Since icons are external URLs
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
            'font-medium text-gray-700 truncate px-0.5 leading-tight',
            'group-hover:text-blue-700',
            isSelected && 'text-blue-700 font-semibold'
          )}
          title={formatIconName(icon.name)}
        >
          {formatIconName(icon.name)}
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
  );
}
