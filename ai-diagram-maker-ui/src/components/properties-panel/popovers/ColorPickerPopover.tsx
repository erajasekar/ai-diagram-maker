"use client";

import React, { useState } from 'react';
import { Pipette } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { SOFT_FILLS, BOLD_FILLS, NEUTRALS } from '@/lib/constants/color-palette';
import { ColorPaletteSection } from './ColorPaletteSection';
import { ColorSwatchButton } from './ColorSwatchButton';
import type { ColorPickerPopoverProps } from '../types';
import { HEX_COLOR_REGEX } from '../regex';
import { DEFAULT_DISPLAY_COLOR, CUSTOM_COLOR_PLACEHOLDER } from '../constants';
import { IconPopoverShell } from './IconPopoverShell';
import { useDiagramThemePalette } from '@/context/DiagramThemeContext';
import { useRecentColors } from '@/hooks/useRecentColors';
import type { ColorThemePalette } from '@/config/color-themes';

/** Extracts the semantic fill colors from the active theme palette */
function getThemeFills(palette: ColorThemePalette): { fill: string; stroke: string; label: string }[] {
  return [
    { fill: palette.primaryFill,   stroke: palette.primaryStroke,   label: 'Primary'   },
    { fill: palette.secondaryFill, stroke: palette.secondaryStroke, label: 'Secondary' },
    { fill: palette.successFill,   stroke: palette.successStroke,   label: 'Success'   },
    { fill: palette.warningFill,   stroke: palette.warningStroke,   label: 'Warning'   },
    { fill: palette.errorFill,     stroke: palette.errorStroke,     label: 'Error'     },
    { fill: palette.entityFill,    stroke: palette.borderSubtle,    label: 'Entity'    },
  ];
}

/** A paired swatch that shows a fill + its stroke border, representing one theme role. */
function ThemeColorSwatch({
  fill,
  stroke,
  label,
  isSelected,
  onSelect,
}: {
  fill: string;
  stroke: string;
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onSelect}
          className={cn(
            'w-7 h-7 rounded-sm border-2 transition-all hover:scale-110',
            isSelected ? 'border-primary ring-2 ring-primary ring-offset-1' : 'border-transparent',
          )}
          style={{
            backgroundColor: fill,
            boxShadow: isSelected ? undefined : `inset 0 0 0 2px ${stroke}`,
          }}
        />
      </TooltipTrigger>
      <TooltipContent side="top">{label} — {fill}</TooltipContent>
    </Tooltip>
  );
}

/**
 * ColorPickerPopover - Icon-based color picker with domain-optimized palette.
 *
 * Sections (in order):
 *  1. Recent     — last 5 custom-picked colors (localStorage)
 *  2. Theme      — current diagram theme's 5 semantic fills
 *  3. Soft Fills — 10 pastel backgrounds for node fills
 *  4. Bold Fills — 10 saturated colors for emphasis nodes
 *  5. Neutrals   — 8 grays from white to black
 *  6. Custom     — hex text input + native color picker
 */
export function ColorPickerPopover({
  value,
  onChange,
  label = 'Color',
  icon,
  triggerVariant,
}: ColorPickerPopoverProps) {
  const [customValue, setCustomValue] = useState(value);
  const palette = useDiagramThemePalette();
  const { recentColors, addRecentColor } = useRecentColors();

  const displayColor = HEX_COLOR_REGEX.test(value) ? value : DEFAULT_DISPLAY_COLOR;
  const themeFills = getThemeFills(palette);

  const handleColorSelect = (color: string) => {
    onChange(color);
    setCustomValue(color);
  };

  const handleCustomChange = (newValue: string) => {
    setCustomValue(newValue);
    if (HEX_COLOR_REGEX.test(newValue)) {
      onChange(newValue);
    }
  };

  const handleCustomCommit = (color: string) => {
    if (HEX_COLOR_REGEX.test(color)) {
      onChange(color);
      addRecentColor(color);
    }
  };

  return (
    <IconPopoverShell
      icon={icon || <Pipette className="h-4 w-4" />}
      ariaLabel={label}
      contentClassName="w-[320px] p-3"
      triggerClassName="relative"
      triggerVariant={triggerVariant}
      triggerExtra={
        <div
          className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border border-border"
          style={{ backgroundColor: displayColor }}
        />
      }
    >
      <div className="space-y-3">

        {/* Recent Colors — only shown if the user has picked custom colors before */}
        {recentColors.length > 0 && (
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Recent</Label>
            <div className="flex gap-1.5">
              {recentColors.map((color) => (
                <ColorSwatchButton
                  key={color}
                  color={color}
                  isSelected={value.toUpperCase() === color.toUpperCase()}
                  onSelect={() => handleColorSelect(color)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Theme Colors — 5 semantic fills from the active diagram theme */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Theme</Label>
          <div className="flex gap-1.5">
            {themeFills.map(({ fill, stroke, label: roleLabel }) => (
              <ThemeColorSwatch
                key={fill}
                fill={fill}
                stroke={stroke}
                label={roleLabel}
                isSelected={value.toUpperCase() === fill.toUpperCase()}
                onSelect={() => handleColorSelect(fill)}
              />
            ))}
          </div>
        </div>

        <div className="border-t pt-2.5 space-y-3">
          {/* Soft Fills */}
          <ColorPaletteSection
            label="Soft Fills"
            colors={SOFT_FILLS}
            value={value}
            onSelect={handleColorSelect}
            cols={10}
          />

          {/* Bold Fills */}
          <ColorPaletteSection
            label="Bold Fills"
            colors={BOLD_FILLS}
            value={value}
            onSelect={handleColorSelect}
            cols={10}
          />

          {/* Neutrals */}
          <ColorPaletteSection
            label="Neutrals"
            colors={NEUTRALS}
            value={value}
            onSelect={handleColorSelect}
            cols={8}
          />
        </div>

        {/* Custom Color */}
        <div className="space-y-2 pt-1 border-t">
          <Label htmlFor="custom-color" className="text-xs text-muted-foreground">
            Custom
          </Label>
          <div className="flex gap-2">
            <Input
              id="custom-color"
              type="text"
              value={customValue}
              onChange={(e) => handleCustomChange(e.target.value)}
              onBlur={(e) => handleCustomCommit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCustomCommit((e.target as HTMLInputElement).value);
              }}
              placeholder={CUSTOM_COLOR_PLACEHOLDER}
              className="text-sm font-mono h-8 flex-1"
            />
            <input
              type="color"
              value={displayColor}
              onChange={(e) => {
                handleCustomChange(e.target.value);
              }}
              onBlur={(e) => handleCustomCommit(e.target.value)}
              className="w-8 h-8 rounded border border-border cursor-pointer"
            />
          </div>
        </div>
      </div>
    </IconPopoverShell>
  );
}
