"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
                className="w-[220px] p-2"
            >
                <div className="space-y-1">
                    {ARROW_STYLES.map((arrow) => (
                        <button
                            key={arrow.value}
                            onClick={() => handleSelect(arrow.value)}
                            className={cn(
                                "w-full flex items-center gap-3 p-2 rounded hover:bg-accent",
                                "border border-transparent transition-colors",
                                value === arrow.value && "bg-accent border-primary"
                            )}
                        >
                            <div className="flex-1 flex flex-col items-start">
                                <span className="text-sm">{arrow.label}</span>
                                <span className="text-xs text-muted-foreground">{arrow.description}</span>
                            </div>
                            <span className="text-xs text-muted-foreground font-mono">{arrow.value}</span>
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    );
}
