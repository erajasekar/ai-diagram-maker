"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MoveRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ArrowStylePopoverProps {
    value: string;
    onChange: (value: string) => void;
}

const ARROW_STYLES = [
    { value: '->', label: 'Forward', description: 'a → b' },
    { value: '<-', label: 'Backward', description: 'a ← b' },
    { value: '<->', label: 'Bidirectional', description: 'a ↔ b' },
    { value: '--', label: 'Undirected', description: 'a — b' },
];

/**
 * ArrowStylePopover - Icon-based connection type selector
 * 
 * Displays arrow types for edges
 */
export function ArrowStylePopover({ value, onChange }: ArrowStylePopoverProps) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (arrowValue: string) => {
        onChange(arrowValue);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Arrow Type"
                >
                    <MoveRight className="h-4 w-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[200px] p-2"
            >
                <div className="flex gap-2 justify-center">
                    {ARROW_STYLES.map((arrow) => (
                        <Tooltip key={arrow.value}>
                            <TooltipTrigger asChild>
                                <button
                                    onClick={() => handleSelect(arrow.value)}
                                    className={cn(
                                        "p-2 rounded hover:bg-accent flex items-center justify-center",
                                        "border-2 transition-all w-12 h-10 text-lg font-bold",
                                        value === arrow.value && "bg-accent border-primary"
                                    )}
                                >
                                    {arrow.description.split(' ')[1]}
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="top">{arrow.label}</TooltipContent>
                        </Tooltip>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
