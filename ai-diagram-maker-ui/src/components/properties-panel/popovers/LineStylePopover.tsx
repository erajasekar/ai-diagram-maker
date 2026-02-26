"use client";

import React from 'react';
import { MoreHorizontal } from 'lucide-react';
import type { LineStylePopoverProps } from '../types';
import { LINE_STYLE_PRESETS } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

/**
 * LineStylePopover - Icon-based line style selector
 *
 * Displays dash patterns with preview
 */
export function LineStylePopover({ value, onChange }: LineStylePopoverProps) {
  const handleSelect = (styleValue: string) => {
    onChange(styleValue);
  };

  return (
    <IconPopoverShell
      icon={<MoreHorizontal className="h-4 w-4" />}
      ariaLabel="Line Style"
      contentClassName="w-[180px] p-2"
    >
      {({ close }) => (
        <div className="flex gap-2 justify-center">
          {LINE_STYLE_PRESETS.map((preset) => (
            <PopoverOptionButton
              key={preset.value}
              isSelected={value === preset.value}
              onClick={() => {
                handleSelect(preset.value);
                close();
              }}
              tooltip={preset.label}
              className="w-12 h-10"
            >
              {preset.pattern === 'solid' && <div className="w-full h-[2px] bg-foreground" />}
              {preset.pattern === 'dashed' && (
                <div
                  className="w-full h-[2px]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to right, currentColor 0, currentColor 4px, transparent 4px, transparent 7px)',
                  }}
                />
              )}
              {preset.pattern === 'long-dashed' && (
                <div
                  className="w-full h-[2px]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to right, currentColor 0, currentColor 8px, transparent 8px, transparent 13px)',
                  }}
                />
              )}
            </PopoverOptionButton>
          ))}
        </div>
      )}
    </IconPopoverShell>
  );
}
