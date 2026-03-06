"use client";

import React from 'react';
import type { LineStylePopoverProps } from '../types';
import { LINE_STYLE_PRESETS } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

function LineStyleIcon({ value }: { value: string }) {
  const dashArray = value === '3' ? '4 3' : value === '5' ? '8 5' : undefined;
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" fill="none">
      <line x1="1" y1="8" x2="19" y2="8"
        stroke="currentColor" strokeWidth="2"
        strokeDasharray={dashArray} strokeLinecap="round" />
    </svg>
  );
}

/**
 * LineStylePopover - Icon-based line style selector
 *
 * Displays dash patterns with preview
 */
export function LineStylePopover({ value, onChange, triggerVariant }: LineStylePopoverProps) {
  const handleSelect = (styleValue: string) => {
    onChange(styleValue);
  };

  return (
    <IconPopoverShell
      icon={<LineStyleIcon value={value} />}
      ariaLabel="Line Style"
      contentClassName="w-[180px] p-2"
      triggerVariant={triggerVariant}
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
              variant="plain"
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
