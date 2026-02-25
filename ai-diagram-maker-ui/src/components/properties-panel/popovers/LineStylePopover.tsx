"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LineStylePopoverProps {
    value: string;
    onChange: (value: string) => void;
}

const LINE_STYLE_PRESETS = [
    { value: '', label: 'Solid', pattern: 'solid' },
    { value: '3', label: 'Dashed', pattern: 'dashed' },
    { value: '5', label: 'Long Dash', pattern: 'long-dashed' },
    { value: '1 2', label: 'Dotted', pattern: 'dotted' },
    { value: '8 2 2 2', label: 'Dash-Dot', pattern: 'dash-dot' },
];

/**
 * LineStylePopover - Visual line style selector for edges
 * 
 * Displays dash patterns with preview
 */
export function LineStylePopover({ value, onChange }: LineStylePopoverProps) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (styleValue: string) => {
        onChange(styleValue);
        setOpen(false);
    };

    // Find matching preset label or show custom
    const currentLabel = LINE_STYLE_PRESETS.find(p => p.value === value)?.label || 'Custom';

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
                className="w-[200px] p-2"
            >
                <div className="space-y-1">
                    {LINE_STYLE_PRESETS.map((preset) => (
                        <button
                            key={preset.value}
                            onClick={() => handleSelect(preset.value)}
                            className={cn(
                                "w-full flex items-center gap-2 p-2 rounded hover:bg-accent",
                                "border border-transparent transition-colors",
                                value === preset.value && "bg-accent border-primary"
                            )}
                        >
                            <span className="text-xs w-20">{preset.label}</span>
                            <div className="flex-1 flex items-center">
                                {preset.pattern === 'solid' && (
                                    <div className="w-full h-[2px] bg-foreground" />
                                )}
                                {preset.pattern === 'dashed' && (
                                    <div className="w-full h-[2px] bg-gradient-to-r from-foreground via-foreground to-transparent bg-[length:8px_2px] bg-repeat-x" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 4px, transparent 4px, transparent 7px)' }} />
                                )}
                                {preset.pattern === 'long-dashed' && (
                                    <div className="w-full h-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 8px, transparent 8px, transparent 13px)' }} />
                                )}
                                {preset.pattern === 'dotted' && (
                                    <div className="w-full h-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 1px, transparent 1px, transparent 3px)' }} />
                                )}
                                {preset.pattern === 'dash-dot' && (
                                    <div className="w-full h-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 8px, transparent 8px, transparent 10px, currentColor 10px, currentColor 12px, transparent 12px, transparent 14px)' }} />
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
