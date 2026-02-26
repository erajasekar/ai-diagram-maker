"use client";

import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ColorSwatchButtonProps } from './popover-types';

/**
 * Color swatch button for color picker palette.
 * Used for Primary, Grayscale, and Pastels sections.
 */
export function ColorSwatchButton({ color, isSelected, onSelect }: ColorSwatchButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onSelect}
          className={cn(
            'w-7 h-7 rounded-full border-2 transition-all hover:scale-110',
            isSelected ? 'border-primary ring-2 ring-primary ring-offset-1' : 'border-border'
          )}
          style={{ backgroundColor: color }}
        />
      </TooltipTrigger>
      <TooltipContent side="top">{color}</TooltipContent>
    </Tooltip>
  );
}
