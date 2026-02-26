"use client";

import React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { PopoverOptionButtonProps } from './popover-types';

const DEFAULT_BUTTON_CLASS =
  'p-2 rounded hover:bg-accent flex items-center justify-center border-2 transition-all';

/**
 * Reusable option button for selection popovers.
 * Wraps content in a tooltip and applies selected-state styling.
 */
export function PopoverOptionButton({
  isSelected,
  onClick,
  tooltip,
  className,
  children,
}: PopoverOptionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          className={cn(DEFAULT_BUTTON_CLASS, className, isSelected && 'bg-accent border-primary')}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}
