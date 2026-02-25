"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronDown, ArrowRight, ArrowLeft, ArrowLeftRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ArrowStylePopoverProps {
    value: string;
    onChange: (value: string) => void;
}

const ARROW_STYLES = [
    { value: '->', label: 'Forward', icon: ArrowRight, description: 'a → b' },
    { value: '<-', label: 'Backward', icon: ArrowLeft, description: 'a ← b' },
    { value: '<->', label: 'Bidirectional', icon: ArrowLeftRight, description: 'a ↔ b' },
    { value: '--', label: 'Undirected', icon: Minus, description: 'a — b' },
];

/**
 * ArrowStylePopover - Connection type selector for edges
 * 
 * Displays arrow types with visual icons
 */
export function ArrowStylePopover({ value, onChange }: ArrowStylePopoverProps) {
    const [open, setOpen] = React.useState(false);

    const handleSelect = (arrowValue: string) => {
        onChange(arrowValue);
        setOpen(false);
    };

    // Find matching arrow label or show value
    const currentLabel = ARROW_STYLES.find(a => a.value === value)?.label || value;
    const CurrentIcon = ARROW_STYLES.find(a => a.value === value)?.icon || ArrowRight;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="h-8 w-[140px] justify-between text-sm"
                >
                    <span className="flex items-center gap-2">
                        <CurrentIcon className="h-4 w-4" />
                        {currentLabel}
                    </span>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[220px] p-2"
            >
                <div className="space-y-1">
                    {ARROW_STYLES.map((arrow) => {
                        const Icon = arrow.icon;
                        return (
                            <button
                                key={arrow.value}
                                onClick={() => handleSelect(arrow.value)}
                                className={cn(
                                    "w-full flex items-center gap-3 p-2 rounded hover:bg-accent",
                                    "border border-transparent transition-colors",
                                    value === arrow.value && "bg-accent border-primary"
                                )}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <div className="flex-1 flex flex-col items-start">
                                    <span className="text-sm">{arrow.label}</span>
                                    <span className="text-xs text-muted-foreground">{arrow.description}</span>
                                </div>
                                <span className="text-xs text-muted-foreground font-mono">{arrow.value}</span>
                            </button>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}
