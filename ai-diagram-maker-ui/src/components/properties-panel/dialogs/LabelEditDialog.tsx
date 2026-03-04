"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Tag, PenLine, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface LabelEditDialogProps {
    value: string;
    onChange: (value: string) => void;
    /** Number of chars before the chip truncates the preview (default 25) */
    truncateAt?: number;
}

/**
 * LabelEditDialog - Popover-based label editor for long plain-text node labels
 *
 * Appears above the bottom properties bar (side="top"), consistent with other
 * property controls like shape and color selectors. Changes are applied explicitly
 * via the Apply button or Enter key — Shift+Enter inserts a newline, Esc discards.
 */
export function LabelEditDialog({ value, onChange, truncateAt = 25 }: LabelEditDialogProps) {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(value);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // D2 stores newlines as the escape sequence \n; the textarea shows actual newlines for editing.
    const toDisplay = (d2Value: string) => d2Value.replace(/\\n/g, '\n');
    const toD2 = (display: string) => display.replace(/\n/g, '\\n');

    // Sync local state when the external value changes (e.g. element switch)
    useEffect(() => {
        setLocalValue(toDisplay(value));
    }, [value]);

    // Focus the textarea when the popover opens
    useEffect(() => {
        if (open) {
            setLocalValue(toDisplay(value));
            requestAnimationFrame(() => textareaRef.current?.focus());
        }
    }, [open]);

    const handleApply = () => {
        onChange(toD2(localValue));
        setOpen(false);
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setLocalValue(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && e.shiftKey) {
            e.preventDefault();
            const el = e.currentTarget;
            const start = el.selectionStart ?? localValue.length;
            const end = el.selectionEnd ?? localValue.length;
            const next = localValue.substring(0, start) + '\n' + localValue.substring(end);
            setLocalValue(next);
            requestAnimationFrame(() => {
                el.selectionStart = start + 1;
                el.selectionEnd = start + 1;
            });
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            handleApply();
        }
        if (e.key === 'Escape') {
            e.stopPropagation();
            setLocalValue(toDisplay(value));
            setOpen(false);
        }
    };

    const truncated = value.length > truncateAt ? `${value.slice(0, truncateAt)}…` : value;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-8 max-w-[220px] gap-2 text-sm font-normal"
                    title={value}
                >
                    <Tag className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{truncated || 'Untitled'}</span>
                    <PenLine className="h-3 w-3 shrink-0 text-muted-foreground ml-auto" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-[320px] p-3 space-y-2"
            >
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Edit Label
                </p>
                <Textarea
                    ref={textareaRef}
                    value={localValue}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter label text…"
                    className="min-h-[100px] resize-none text-sm"
                    spellCheck={false}
                />
                <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                        Enter to apply · Shift+Enter for newline
                    </p>
                    <Button size="sm" className="h-7 gap-1.5 px-3 text-xs" onClick={handleApply}>
                        <Check className="h-3 w-3" />
                        Apply
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
