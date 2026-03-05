"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { POPOVER_ICON_BUTTON_CLASS, POPOVER_SIDE, POPOVER_ALIGN } from '../constants';
import type { IconPopoverShellProps } from './popover-types';

/**
 * Shared popover shell for icon-triggered property selectors.
 * Handles open state, trigger button, and content positioning.
 */
export function IconPopoverShell({
  icon,
  ariaLabel,
  contentClassName,
  triggerClassName,
  triggerExtra,
  triggerVariant = 'outline',
  side = POPOVER_SIDE,
  align = POPOVER_ALIGN,
  children,
}: IconPopoverShellProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={triggerVariant}
          size="icon"
          className={triggerClassName ? `${POPOVER_ICON_BUTTON_CLASS} ${triggerClassName}` : POPOVER_ICON_BUTTON_CLASS}
          aria-label={ariaLabel}
        >
          {icon}
          {triggerExtra}
        </Button>
      </PopoverTrigger>
      <PopoverContent side={side} align={align} className={contentClassName}>
        {typeof children === 'function' ? children({ close }) : children}
      </PopoverContent>
    </Popover>
  );
}
