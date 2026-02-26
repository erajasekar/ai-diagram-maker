"use client";

import React, { useState } from 'react';
import { Pipette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_COLOR_PALETTE } from '@/lib/constants/color-palette';
import { cn } from '@/lib/utils';
import type { ColorPickerPopoverProps } from '../types';
import { HEX_COLOR_REGEX } from '../regex';
import { POPOVER_ICON_BUTTON_CLASS, POPOVER_SIDE, POPOVER_ALIGN, DEFAULT_DISPLAY_COLOR, CUSTOM_COLOR_PLACEHOLDER } from '../constants';

/**
 * ColorPickerPopover - Icon-based color picker with palette
 * 
 * Displays a color picker icon that opens a popover with:
 * - Predefined color palette (primary, grayscale, pastels)
 * - Custom color input
 * - Native color picker
 */
export function ColorPickerPopover({ value, onChange, label = 'Color', icon }: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [customValue, setCustomValue] = useState(value);

  const handleColorSelect = (color: string) => {
    onChange(color);
    setCustomValue(color);
  };

  const handleCustomChange = (newValue: string) => {
    setCustomValue(newValue);
    onChange(newValue);
  };

  // Normalize color value for display
  const displayColor = HEX_COLOR_REGEX.test(value) ? value : DEFAULT_DISPLAY_COLOR;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={`${POPOVER_ICON_BUTTON_CLASS} relative`}
          aria-label={label}
        >
          {icon || <Pipette className="h-4 w-4" />}
          <div 
            className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border border-border"
            style={{ backgroundColor: displayColor }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side={POPOVER_SIDE}
        align={POPOVER_ALIGN}
        className="w-[280px] p-3"
      >
        <div className="space-y-3">
          {/* Color Palette */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Primary Colors</Label>
            <div className="grid grid-cols-8 gap-1.5">
              {DEFAULT_COLOR_PALETTE.primary.map((color) => (
                <Tooltip key={color}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => handleColorSelect(color)}
                      className={cn(
                        "w-7 h-7 rounded-full border-2 transition-all hover:scale-110",
                        value.toUpperCase() === color.toUpperCase()
                          ? "border-primary ring-2 ring-primary ring-offset-1"
                          : "border-border"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">{color}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Grayscale</Label>
            <div className="grid grid-cols-8 gap-1.5">
              {DEFAULT_COLOR_PALETTE.grayscale.map((color) => (
                <Tooltip key={color}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => handleColorSelect(color)}
                      className={cn(
                        "w-7 h-7 rounded-full border-2 transition-all hover:scale-110",
                        value.toUpperCase() === color.toUpperCase()
                          ? "border-primary ring-2 ring-primary ring-offset-1"
                          : "border-border"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">{color}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Pastels</Label>
            <div className="grid grid-cols-8 gap-1.5">
              {DEFAULT_COLOR_PALETTE.pastels.map((color) => (
                <Tooltip key={color}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => handleColorSelect(color)}
                      className={cn(
                        "w-7 h-7 rounded-full border-2 transition-all hover:scale-110",
                        value.toUpperCase() === color.toUpperCase()
                          ? "border-primary ring-2 ring-primary ring-offset-1"
                          : "border-border"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">{color}</TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>

          {/* Custom Color Input */}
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
      </PopoverContent>
    </Popover>
  );
}
