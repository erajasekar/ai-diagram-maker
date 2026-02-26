"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { FileText } from 'lucide-react';
import type { MarkdownEditPopoverProps } from '../types';
import { POPOVER_SIDE, POPOVER_ALIGN, MARKDOWN_PLACEHOLDER } from '../constants';

/**
 * MarkdownEditPopover - Dedicated markdown editor in a popover
 * 
 * Provides a larger textarea for editing markdown content
 */
export function MarkdownEditPopover({ value, onChange }: MarkdownEditPopoverProps) {
    const [open, setOpen] = React.useState(false);
    const [localValue, setLocalValue] = React.useState(value);

    React.useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleApply = () => {
        onChange(localValue);
        setOpen(false);
    };

    const handleCancel = () => {
        setLocalValue(value);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className="h-8 gap-2 text-sm"
                >
                    <FileText className="h-4 w-4" />
                    Edit Markdown
                </Button>
            </PopoverTrigger>
            <PopoverContent
                side="top"
                align="start"
                className="w-[400px] p-4"
            >
                <div className="space-y-3">
                    <Label htmlFor="markdown-content" className="text-sm font-medium">
                        Markdown Content
                    </Label>
                    <Textarea
                        id="markdown-content"
                        value={localValue}
                        onChange={(e) => setLocalValue(e.target.value)}
                        placeholder={MARKDOWN_PLACEHOLDER}
                        className="min-h-[200px] font-mono text-sm"
                    />
                    <div className="flex gap-2 justify-end">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancel}
                        >
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleApply}
                        >
                            Apply
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
