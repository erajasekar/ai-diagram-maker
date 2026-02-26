"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Tag, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';

interface LabelEditDialogProps {
    value: string;
    onChange: (value: string) => void;
    /** Number of chars before the chip truncates the preview (default 25) */
    truncateAt?: number;
}

/**
 * LabelEditDialog - Focused dialog for editing long plain-text node labels
 *
 * Trigger in the bottom bar shows a truncated chip with an edit icon.
 * The dialog provides a spacious multi-line textarea with a live character counter.
 */
export function LabelEditDialog({ value, onChange, truncateAt = 25 }: LabelEditDialogProps) {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(value);

    useEffect(() => {
        if (open) setLocalValue(value);
    }, [open, value]);

    const handleApply = useCallback(() => {
        onChange(localValue);
        setOpen(false);
    }, [localValue, onChange]);

    const handleCancel = useCallback(() => {
        setLocalValue(value);
        setOpen(false);
    }, [value]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleApply();
            }
        },
        [handleApply]
    );

    const truncated = value.length > truncateAt ? `${value.slice(0, truncateAt)}…` : value;

    return (
        <>
            {/* Trigger chip */}
            <Button
                variant="outline"
                size="sm"
                className="h-8 max-w-[220px] gap-2 text-sm font-normal"
                onClick={() => setOpen(true)}
                title={value}
            >
                <Tag className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{truncated || 'Untitled'}</span>
                <PenLine className="h-3 w-3 shrink-0 text-muted-foreground ml-auto" />
            </Button>

            <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) handleCancel(); else setOpen(true); }}>
                <DialogContent
                    className="w-full max-w-[480px] gap-0 p-0 overflow-hidden"
                    onInteractOutside={(e) => e.preventDefault()}
                >
                    <DialogHeader className="px-6 py-4 border-b border-border">
                        <DialogTitle className="flex items-center gap-2 text-base">
                            <Tag className="h-4 w-4 text-muted-foreground" />
                            Edit Label
                        </DialogTitle>
                    </DialogHeader>

                    <div className="px-6 py-5">
                        <Textarea
                            value={localValue}
                            onChange={(e) => setLocalValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Enter label text…"
                            className="min-h-[120px] resize-none text-sm"
                            autoFocus
                        />
                        <p className="mt-2 text-xs text-muted-foreground text-right">
                            {localValue.length} characters
                        </p>
                    </div>

                    <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20">
                        <span className="text-xs text-muted-foreground mr-auto self-center">
                            Press <kbd className="rounded border border-border px-1 py-0.5 text-xs font-mono bg-muted">⌘ Enter</kbd> to apply
                        </span>
                        <Button variant="outline" size="sm" onClick={handleCancel}>
                            Cancel
                        </Button>
                        <Button size="sm" onClick={handleApply}>
                            Apply
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
