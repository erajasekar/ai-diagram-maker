"use client";

import React from 'react';
import { Label } from '@/components/ui/label';
import { ColorSwatchButton } from './ColorSwatchButton';
import type { ColorPaletteSectionProps } from './popover-types';

/**
 * Renders a labeled color palette section with a swatch grid.
 */
export function ColorPaletteSection({ label, colors, value, onSelect, cols = 8 }: ColorPaletteSectionProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {colors.map((color) => (
          <ColorSwatchButton
            key={color}
            color={color}
            isSelected={value.toUpperCase() === color.toUpperCase()}
            onSelect={() => onSelect(color)}
          />
        ))}
      </div>
    </div>
  );
}
