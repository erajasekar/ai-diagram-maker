"use client";

import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { PopoverOptionButtonProps } from './popover-types';

const BASE_CLASS = 'p-2 rounded flex items-center justify-center transition-colors';

const VARIANT_CLASSES = {
  default: 'border-2 hover:bg-accent',
  plain: 'border-0 hover:bg-accent',
} as const;

const SELECTED_CLASSES = {
  default: 'bg-accent border-primary',
  plain: 'bg-accent/50',
} as const;

/**
 * Reusable option button for selection popovers.
 * Wraps content in a tooltip and applies selected-state styling.
 * Use variant="plain" for Mermaid-style (no border, hover bg only).
 */
export function PopoverOptionButton({
  isSelected,
  onClick,
  tooltip,
  className,
  children,
  variant = 'default',
}: PopoverOptionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          className={cn(
            BASE_CLASS,
            VARIANT_CLASSES[variant],
            isSelected && SELECTED_CLASSES[variant],
            className
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}
