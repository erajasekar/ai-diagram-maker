"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LineStylePopoverProps } from '../types';
import { LINE_STYLE_PRESETS, POPOVER_ICON_BUTTON_CLASS, POPOVER_SIDE, POPOVER_ALIGN } from '../constants';

/**
 * LineStylePopover - Icon-based line style selector
 * 
 * Displays dash patterns with preview
 */
export function LineStylePopover({ value, onChange }: LineStylePopoverProps) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (styleValue: string) => {
        onChange(styleValue);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className={POPOVER_ICON_BUTTON_CLASS}
                    aria-label="Line Style"
                >
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side={POPOVER_SIDE}
                align={POPOVER_ALIGN}
                className="w-[180px] p-2"
            >
                <div className="flex gap-2 justify-center">
                    {LINE_STYLE_PRESETS.map((preset) => (
                        <Tooltip key={preset.value}>
                            <TooltipTrigger asChild>
                                <button
                                    onClick={() => handleSelect(preset.value)}
                                    className={cn(
                                        "p-2 rounded hover:bg-accent flex items-center justify-center",
                                        "border-2 transition-all w-12 h-10",
                                        value === preset.value && "bg-accent border-primary"
                                    )}
                                >
                                    {preset.pattern === 'solid' && (
                                        <div className="w-full h-[2px] bg-foreground" />
                                    )}
                                    {preset.pattern === 'dashed' && (
                                        <div className="w-full h-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 4px, transparent 4px, transparent 7px)' }} />
                                    )}
                                    {preset.pattern === 'long-dashed' && (
                                        <div className="w-full h-[2px]" style={{ backgroundImage: 'repeating-linear-gradient(to right, currentColor 0, currentColor 8px, transparent 8px, transparent 13px)' }} />
                                    )}
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="top">{preset.label}</TooltipContent>
                        </Tooltip>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
