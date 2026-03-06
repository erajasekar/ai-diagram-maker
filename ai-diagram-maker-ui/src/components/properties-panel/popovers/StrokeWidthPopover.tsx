"use client";

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import type { StrokeWidthPopoverProps } from '../types';
import { STROKE_WIDTH_PRESETS, STROKE_WIDTH_MIN, STROKE_WIDTH_MAX, clampStrokeWidth, INPUT_CLASS } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

function StrokeWidthIcon({ value }: { value: string }) {
  const w = Math.min(clampStrokeWidth(value), 6);
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" fill="none">
      <line x1="2" y1="8" x2="18" y2="8"
        stroke="currentColor" strokeWidth={w} strokeLinecap="round" />
    </svg>
  );
}

/**
 * StrokeWidthPopover - Icon-based line thickness selector
 *
 * Displays preset stroke widths with visual preview + custom input
 */
export function StrokeWidthPopover({ value, onChange, triggerVariant }: StrokeWidthPopoverProps) {
  const clampedValue = String(clampStrokeWidth(value));
  const [customValue, setCustomValue] = useState(clampedValue);

  useEffect(() => {
    setCustomValue(clampedValue);
  }, [clampedValue]);

  const handlePresetSelect = (presetValue: string) => {
    onChange(presetValue);
    setCustomValue(presetValue);
  };

  const handleCustomChange = (newValue: string) => {
    const clamped = String(clampStrokeWidth(newValue));
    setCustomValue(clamped);
    onChange(clamped);
  };

  return (
    <IconPopoverShell
      icon={<StrokeWidthIcon value={clampedValue} />}
      ariaLabel="Stroke Width"
      contentClassName="w-[200px] p-3"
      triggerVariant={triggerVariant}
    >
      {({ close }) => (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Presets</Label>
            <div className="flex gap-2">
              {STROKE_WIDTH_PRESETS.map((preset) => (
                <PopoverOptionButton
                  key={preset.value}
                  isSelected={clampedValue === preset.value}
                  onClick={() => {
                    handlePresetSelect(preset.value);
                    close();
                  }}
                  tooltip={`${preset.label} (${preset.value}px)`}
                  variant="plain"
                  className="w-10 h-10"
                >
                  <div className={cn('w-full bg-foreground rounded', preset.preview)} />
                </PopoverOptionButton>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Label htmlFor="custom-width" className="text-xs text-muted-foreground">
              Custom
            </Label>
            <Input
              id="custom-width"
              type="number"
              value={customValue}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="Enter width"
              className={INPUT_CLASS}
              min={STROKE_WIDTH_MIN}
              max={STROKE_WIDTH_MAX}
            />
          </div>
        </div>
      )}
    </IconPopoverShell>
  );
}
