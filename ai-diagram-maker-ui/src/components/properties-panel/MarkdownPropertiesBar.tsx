"use client";

import React, { useState, useEffect } from 'react';
import { D2Code, updateMarkdownContent } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Palette, Frame } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { MarkdownEditPopover } from './popovers/MarkdownEditPopover';
import type { PropertiesBarProps } from './types';
import type { D2MarkdownBlock } from '@/lib/d2-parser/types';

/**
 * MarkdownPropertiesBar - Horizontal property editor for markdown blocks
 * 
 * Displays: Markdown Editor (inline ≤15 chars, popover >15 chars), Background Color (icon), Border Color (icon)
 * All changes are auto-saved after 500ms debounce
 */
export function MarkdownPropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
}: PropertiesBarProps) {
    const markdownData = element.data as D2MarkdownBlock;

    // Local state for immediate UI updates
    const [content, setContent] = useState(markdownData.content || '');
    const [fillColor, setFillColor] = useState(markdownData.style?.fill || '');
    const [strokeColor, setStrokeColor] = useState(markdownData.style?.stroke || '');

    // Reset local state when element changes
    useEffect(() => {
        setContent(markdownData.content || '');
        setFillColor(markdownData.style?.fill || '');
        setStrokeColor(markdownData.style?.stroke || '');
    }, [element.id]);

    // Debounced autosave function
    const debouncedSave = useDebouncedCallback(
        (property: string, value: string) => {
            const d2 = D2Code.parse(d2Code);
            const selector = d2.at(blockInfo.startLine, blockInfo.endLine);

            if (value) {
                selector.set(property, value);
            } else {
                selector.remove(property);
            }

            onCodeUpdate(d2.toString());
        },
        500
    );

    // Property change handlers
    const handleContentChange = (value: string) => {
        setContent(value);
        
        // Update markdown content using the specialized function
        const lines = d2Code.split('\n');
        const delta = updateMarkdownContent(lines, blockInfo.startLine, blockInfo.endLine, value);
        const updatedCode = lines.join('\n');
        
        onCodeUpdate(updatedCode);
    };

    const handleFillChange = (value: string) => {
        setFillColor(value);
        debouncedSave('style.fill', value);
    };

    const handleStrokeChange = (value: string) => {
        setStrokeColor(value);
        debouncedSave('style.stroke', value);
    };

    return (
        <>
            {/* Markdown Editor: inline when ≤15 chars, popover when >15 chars */}
            <div className="flex items-center gap-2">
                {content.length <= 15 ? (
                    <Input
                        value={content}
                        onChange={(e) => handleContentChange(e.target.value)}
                        placeholder="Markdown content..."
                        className="text-sm h-8 min-w-[120px]"
                    />
                ) : (
                    <MarkdownEditPopover
                        value={content}
                        onChange={handleContentChange}
                    />
                )}
            </div>

            {/* Background Color - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ColorPickerPopover
                    value={fillColor}
                    onChange={handleFillChange}
                    label="Background"
                    icon={<Palette className="h-4 w-4" />}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Background Color</p>
              </TooltipContent>
            </Tooltip>

            {/* Border Color - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ColorPickerPopover
                    value={strokeColor}
                    onChange={handleStrokeChange}
                    label="Border"
                    icon={<Frame className="h-4 w-4" />}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Border Color</p>
              </TooltipContent>
            </Tooltip>
        </>
    );
}
