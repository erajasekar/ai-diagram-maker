"use client";

import React, { useState } from 'react';
import { Minus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import type { StrokeWidthPopoverProps } from '../types';
import { STROKE_WIDTH_PRESETS, INPUT_CLASS } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { PopoverOptionButton } from './PopoverOptionButton';

/**
 * StrokeWidthPopover - Icon-based line thickness selector
 *
 * Displays preset stroke widths with visual preview + custom input
 */
export function StrokeWidthPopover({ value, onChange }: StrokeWidthPopoverProps) {
  const [customValue, setCustomValue] = useState(value);

  const handlePresetSelect = (presetValue: string) => {
    onChange(presetValue);
    setCustomValue(presetValue);
  };

  const handleCustomChange = (newValue: string) => {
    setCustomValue(newValue);
    onChange(newValue);
  };

  return (
    <IconPopoverShell
      icon={<Minus className="h-4 w-4" />}
      ariaLabel="Stroke Width"
      contentClassName="w-[200px] p-3"
    >
      {({ close }) => (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Presets</Label>
            <div className="flex gap-2">
              {STROKE_WIDTH_PRESETS.map((preset) => (
                <PopoverOptionButton
                  key={preset.value}
                  isSelected={value === preset.value}
                  onClick={() => {
                    handlePresetSelect(preset.value);
                    close();
                  }}
                  tooltip={`${preset.label} (${preset.value}px)`}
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
              min="1"
              max="20"
            />
          </div>
        </div>
      )}
    </IconPopoverShell>
  );
}
