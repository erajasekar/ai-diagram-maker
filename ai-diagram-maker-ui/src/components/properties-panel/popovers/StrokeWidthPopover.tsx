"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDown } from 'lucide-react';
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
 * StrokeWidthPopover - Visual line thickness selector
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
    };

    const handleCustomApply = () => {
        onChange(customValue);
        setOpen(false);
    };

    // Find matching preset label or show value
    const currentLabel = STROKE_WIDTH_PRESETS.find(p => p.value === value)?.label || value;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="h-8 w-[110px] justify-between text-sm"
                >
                    <span className="truncate">{currentLabel}</span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[240px] p-3"
            >
                <div className="space-y-3">
                    {/* Preset Options */}
                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Presets</Label>
                        <div className="space-y-1">
                            {STROKE_WIDTH_PRESETS.map((preset) => (
                                <button
                                    key={preset.value}
                                    onClick={() => handlePresetSelect(preset.value)}
                                    className={cn(
                                        "w-full flex items-center gap-3 p-2 rounded hover:bg-accent",
                                        "border border-transparent transition-colors",
                                        value === preset.value && "bg-accent border-primary"
                                    )}
                                >
                                    <div className="flex-1 flex items-center gap-2">
                                        <span className="text-xs w-20 text-left">{preset.label}</span>
                                        <div className={cn("flex-1 bg-foreground rounded", preset.preview)} />
                                    </div>
                                    <span className="text-xs text-muted-foreground">{preset.value}px</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Custom Input */}
                    <div className="space-y-2 pt-2 border-t">
                        <Label htmlFor="custom-width" className="text-xs text-muted-foreground">
                            Custom
                        </Label>
                        <div className="flex gap-2">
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
                            <Button
                                size="sm"
                                onClick={handleCustomApply}
                                className="h-8"
                            >
                                Apply
                            </Button>
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
