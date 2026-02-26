"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Shapes } from 'lucide-react';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { ShapeSelectPopoverProps } from '../types';
import { POPOVER_ICON_BUTTON_CLASS, POPOVER_SIDE, POPOVER_ALIGN } from '../constants';

/**
 * ShapeSelectPopover - Icon-based shape selector
 * 
 * Displays all D2 shapes in a scrollable grid layout
 */
export function ShapeSelectPopover({ value, onChange }: ShapeSelectPopoverProps) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (shape: string) => {
        onChange(shape);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className={POPOVER_ICON_BUTTON_CLASS}
                    aria-label="Shape"
                >
                    <Shapes className="h-4 w-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side={POPOVER_SIDE}
                align={POPOVER_ALIGN}
                className="w-[280px] p-2"
            >
                <div className="grid grid-cols-5 gap-1.5 max-h-[200px] overflow-y-auto">
                    {D2_SHAPES.map((shape) => (
                        <Tooltip key={shape}>
                            <TooltipTrigger asChild>
                                <button
                                    onClick={() => handleSelect(shape)}
                                    className={cn(
                                        "p-1.5 rounded hover:bg-accent",
                                        "border-2 transition-all hover:scale-105",
                                        value === shape && "bg-accent border-primary"
                                    )}
                                >
                                    <Image
                                        src={`/shapes/${shape}.svg`}
                                        alt={shape}
                                        width={24}
                                        height={24}
                                        className="w-6 h-6 object-contain"
                                    />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="top">{shape}</TooltipContent>
                        </Tooltip>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
