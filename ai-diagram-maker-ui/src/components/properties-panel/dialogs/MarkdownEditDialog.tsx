"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Streamdown } from 'streamdown';
import { FileText, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';

interface MarkdownEditDialogProps {
    value: string;
    onChange: (value: string) => void;
    /** Short preview string shown on the trigger chip (auto-derived if not provided) */
    previewLabel?: string;
}

/**
 * MarkdownEditDialog - Split-pane dialog for editing markdown content
 *
 * Left panel: monospace textarea for raw markdown source
 * Right panel: live Streamdown-rendered preview that updates on every keystroke
 *
 * Trigger in the bottom bar appears as a compact content chip.
 */
export function MarkdownEditDialog({ value, onChange, previewLabel }: MarkdownEditDialogProps) {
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

    const chipLabel = previewLabel ?? (value ? value.split('\n')[0].replace(/^#+\s*/, '').trim() : '');
    const displayLabel = chipLabel.length > 22 ? `${chipLabel.slice(0, 22)}…` : chipLabel || 'Empty';

    return (
        <>
            {/* Trigger chip */}
            <Button
                variant="outline"
                size="sm"
                className="h-8 max-w-[220px] gap-2 text-sm font-normal"
                onClick={() => setOpen(true)}
                title={value || 'No markdown content'}
            >
                <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate text-muted-foreground">{displayLabel}</span>
                <PenLine className="h-3 w-3 shrink-0 text-muted-foreground ml-auto" />
            </Button>

            <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) handleCancel(); else setOpen(true); }}>
                <DialogContent
                    className="w-[90vw] max-w-[860px] p-0 gap-0 overflow-hidden"
                    onInteractOutside={(e) => e.preventDefault()}
                >
                    <DialogHeader className="px-6 py-4 border-b border-border">
                        <DialogTitle className="flex items-center gap-2 text-base">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            Edit Markdown Content
                        </DialogTitle>
                    </DialogHeader>

                    {/* Split pane body */}
                    <div className="grid grid-cols-2 divide-x divide-border" style={{ height: '420px' }}>
                        {/* Left: source editor */}
                        <div className="flex flex-col min-h-0 overflow-hidden">
                            <div className="px-4 py-2 border-b border-border bg-muted/30 shrink-0">
                                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                    Markdown Source
                                </span>
                            </div>
                            <div className="flex-1 min-h-0 overflow-hidden">
                                <Textarea
                                    value={localValue}
                                    onChange={(e) => setLocalValue(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="# Heading&#10;*italic*, **bold**&#10;&#10;Write markdown here..."
                                    className="w-full h-full min-h-0 resize-none rounded-none border-0 font-mono text-sm focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto [field-sizing:fixed]"
                                    autoFocus
                                    spellCheck={false}
                                />
                            </div>
                        </div>

                        {/* Right: live preview */}
                        <div className="flex flex-col overflow-hidden">
                            <div className="px-4 py-2 border-b border-border bg-muted/30">
                                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                    Preview
                                </span>
                            </div>
                            <div className="flex-1 overflow-y-auto px-5 py-4 prose prose-sm dark:prose-invert max-w-none">
                                {localValue.trim() ? (
                                    <Streamdown parseIncompleteMarkdown={false} className="text-sm">
                                        {localValue}
                                    </Streamdown>
                                ) : (
                                    <p className="text-muted-foreground text-sm italic">
                                        Preview will appear here as you type…
                                    </p>
                                )}
                            </div>
                        </div>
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
