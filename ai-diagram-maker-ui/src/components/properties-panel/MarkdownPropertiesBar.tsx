"use client";

import React, { useState, useEffect } from 'react';
import { updateMarkdownContent } from '@/lib/d2-document';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Palette, Frame } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { MarkdownEditDialog } from './dialogs/MarkdownEditDialog';
import type { PropertiesBarProps } from './types';
import type { D2MarkdownBlock } from '@/lib/d2-parser/types';
import { usePropertySave } from './usePropertySave';
import { TOOLTIP_CONTENT_CLASS } from './constants';

/**
 * MarkdownPropertiesBar - Horizontal property editor for markdown blocks
 *
 * Displays: Markdown Editor (split-pane dialog with live preview), Background Color (icon), Border Color (icon)
 * All changes are applied immediately when the dialog is confirmed
 */
export function MarkdownPropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
    embeddedTriggerVariant,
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

    const debouncedSave = usePropertySave(d2Code, blockInfo, onCodeUpdate);

    // Property change handlers
    const handleContentChange = (value: string) => {
        setContent(value);
        
        // Update markdown content using the specialized function
        const lines = d2Code.split('\n');
        updateMarkdownContent(lines, blockInfo.startLine, blockInfo.endLine, value);
        onCodeUpdate(lines.join('\n'));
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
            {/* Markdown Editor: always use split-pane dialog for consistent editing experience */}
            <div className="flex items-center gap-2">
                <MarkdownEditDialog
                    value={content}
                    onChange={handleContentChange}
                />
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
                    triggerVariant={embeddedTriggerVariant}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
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
                    triggerVariant={embeddedTriggerVariant}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                <p className="font-medium">Border Color</p>
              </TooltipContent>
            </Tooltip>
        </>
    );
}
