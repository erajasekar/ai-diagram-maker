"use client";

import React from 'react';
import { Label } from '@/components/ui/label';
import { ColorSwatchButton } from './ColorSwatchButton';
import type { ColorPaletteSectionProps } from './popover-types';

/**
 * Renders a labeled color palette section (Primary, Grayscale, Pastels).
 */
export function ColorPaletteSection({ label, colors, value, onSelect }: ColorPaletteSectionProps) {
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="grid grid-cols-8 gap-1.5">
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
