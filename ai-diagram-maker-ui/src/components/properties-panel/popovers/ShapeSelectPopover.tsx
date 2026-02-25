"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDown } from 'lucide-react';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface ShapeSelectPopoverProps {
    value: string;
    onChange: (value: string) => void;
}

/**
 * ShapeSelectPopover - Grid-based shape selector in a popover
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
                    role="combobox"
                    aria-expanded={open}
                    className="h-8 w-[140px] justify-between text-sm"
                >
                    <span className="truncate">{value || 'Select shape'}</span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[360px] p-2"
            >
                <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                    {D2_SHAPES.map((shape) => (
                        <button
                            key={shape}
                            onClick={() => handleSelect(shape)}
                            className={cn(
                                "flex flex-col items-center gap-2 p-2 rounded hover:bg-accent",
                                "border border-transparent transition-colors",
                                value === shape && "bg-accent border-primary"
                            )}
                        >
                            <Image
                                src={`/shapes/${shape}.svg`}
                                alt={shape}
                                width={32}
                                height={32}
                                className="w-8 h-8 object-contain bg-white rounded border border-gray-200"
                            />
                            <span className="text-xs text-center">{shape}</span>
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
