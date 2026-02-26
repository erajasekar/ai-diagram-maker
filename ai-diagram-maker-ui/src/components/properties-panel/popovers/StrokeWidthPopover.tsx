"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Minus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface StrokeWidthPopoverProps {
    value: string;
    onChange: (value: string) => void;
}

const STROKE_WIDTH_PRESETS = [
    { value: '1', label: 'Thin', preview: 'h-[1px]' },
    { value: '2', label: 'Normal', preview: 'h-[2px]' },
    { value: '3', label: 'Medium', preview: 'h-[3px]' },
    { value: '4', label: 'Thick', preview: 'h-[4px]' },
    { value: '6', label: 'Extra Thick', preview: 'h-[6px]' },
];

/**
 * StrokeWidthPopover - Icon-based line thickness selector
 * 
 * Displays preset stroke widths with visual preview + custom input
 */
export function StrokeWidthPopover({ value, onChange }: StrokeWidthPopoverProps) {
    const [open, setOpen] = React.useState(false);
    const [customValue, setCustomValue] = React.useState(value);

    const handlePresetSelect = (presetValue: string) => {
        onChange(presetValue);
        setCustomValue(presetValue);
        setOpen(false);
    };

    const handleCustomChange = (newValue: string) => {
        setCustomValue(newValue);
        onChange(newValue);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Stroke Width"
                >
                    <Minus className="h-4 w-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[200px] p-3"
            >
                <div className="space-y-3">
                    {/* Preset Options - Row layout with only visual */}
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Presets</Label>
                        <div className="flex gap-2">
                            {STROKE_WIDTH_PRESETS.map((preset) => (
                                <Tooltip key={preset.value}>
                                    <TooltipTrigger asChild>
                                        <button
                                            onClick={() => handlePresetSelect(preset.value)}
                                            className={cn(
                                                "p-2 rounded hover:bg-accent flex items-center justify-center",
                                                "border-2 transition-all w-10 h-10",
                                                value === preset.value && "bg-accent border-primary"
                                            )}
                                        >
                                            <div className={cn("w-full bg-foreground rounded", preset.preview)} />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">{`${preset.label} (${preset.value}px)`}</TooltipContent>
                                </Tooltip>
                            ))}
                        </div>
                    </div>

                    {/* Custom Input */}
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
                            className="text-sm h-8"
                            min="1"
                            max="20"
                        />
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
