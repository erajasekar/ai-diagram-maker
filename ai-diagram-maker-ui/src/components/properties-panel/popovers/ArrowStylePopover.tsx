"use client";

import React from 'react';
import { MoveRight } from 'lucide-react';
import type { ArrowStylePopoverProps } from '../types';
import { ARROW_STYLES } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

/**
 * ArrowStylePopover - Icon-based connection type selector
 *
 * Displays arrow types for edges
 */
export function ArrowStylePopover({ value, onChange, triggerVariant }: ArrowStylePopoverProps) {
  const handleSelect = (arrowValue: string) => {
    onChange(arrowValue);
  };

  return (
    <IconPopoverShell
      icon={<MoveRight className="h-4 w-4" />}
      ariaLabel="Arrow Type"
      contentClassName="w-[200px] p-2"
      triggerVariant={triggerVariant}
    >
      {({ close }) => (
        <div className="flex gap-2 justify-center">
          {ARROW_STYLES.map((arrow) => (
            <PopoverOptionButton
              key={arrow.value}
              isSelected={value === arrow.value}
              onClick={() => {
                handleSelect(arrow.value);
                close();
              }}
              tooltip={arrow.label}
              variant="plain"
              className="w-12 h-10 text-lg font-bold"
            >
              {arrow.description.split(' ')[1]}
            </PopoverOptionButton>
          ))}
        </div>
      )}
    </IconPopoverShell>
  );
}
