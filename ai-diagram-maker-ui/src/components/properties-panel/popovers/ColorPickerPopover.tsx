"use client";

import React, { useState } from 'react';
import { Pipette } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_COLOR_PALETTE } from '@/lib/constants/color-palette';
import { ColorPaletteSection } from './ColorPaletteSection';
import type { ColorPickerPopoverProps } from '../types';
import { HEX_COLOR_REGEX } from '../regex';
import { DEFAULT_DISPLAY_COLOR, CUSTOM_COLOR_PLACEHOLDER } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';

/**
 * ColorPickerPopover - Icon-based color picker with palette
 *
 * Displays a color picker icon that opens a popover with:
 * - Predefined color palette (primary, grayscale, pastels)
 * - Custom color input
 * - Native color picker
 */
export function ColorPickerPopover({
  value,
  onChange,
  label = 'Color',
  icon,
}: ColorPickerPopoverProps) {
  const [customValue, setCustomValue] = useState(value);

  const handleColorSelect = (color: string) => {
    onChange(color);
    setCustomValue(color);
  };

  const handleCustomChange = (newValue: string) => {
    setCustomValue(newValue);
    onChange(newValue);
  };

  const displayColor = HEX_COLOR_REGEX.test(value) ? value : DEFAULT_DISPLAY_COLOR;

  return (
    <IconPopoverShell
      icon={icon || <Pipette className="h-4 w-4" />}
      ariaLabel={label}
      contentClassName="w-[280px] p-3"
      triggerClassName="relative"
      triggerExtra={
        <div
          className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border border-border"
          style={{ backgroundColor: displayColor }}
        />
      }
    >
      <div className="space-y-3">
        <ColorPaletteSection
          label="Primary Colors"
          colors={DEFAULT_COLOR_PALETTE.primary}
          value={value}
          onSelect={handleColorSelect}
        />
        <ColorPaletteSection
          label="Grayscale"
          colors={DEFAULT_COLOR_PALETTE.grayscale}
          value={value}
          onSelect={handleColorSelect}
        />
        <ColorPaletteSection
          label="Pastels"
          colors={DEFAULT_COLOR_PALETTE.pastels}
          value={value}
          onSelect={handleColorSelect}
        />

        <div className="space-y-2 pt-2 border-t">
          <Label htmlFor="custom-color" className="text-xs text-muted-foreground">
            Custom Color
          </Label>
          <div className="flex gap-2">
            <Input
              id="custom-color"
              type="text"
              value={customValue}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder={CUSTOM_COLOR_PLACEHOLDER}
              className="text-sm font-mono h-8 flex-1"
            />
            <input
              type="color"
              value={displayColor}
              onChange={(e) => handleCustomChange(e.target.value)}
              className="w-8 h-8 rounded border border-border cursor-pointer"
            />
          </div>
        </div>
      </div>
    </IconPopoverShell>
  );
}
