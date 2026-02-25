"use client";

import React, { useState, useEffect } from 'react';
import { D2Code, updateMarkdownContent } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { Input } from '@/components/ui/input';
import { MarkdownEditPopover } from './popovers/MarkdownEditPopover';
import type { PropertiesBarProps } from './types';
import type { D2MarkdownBlock } from '@/lib/d2-parser/types';

/**
 * MarkdownPropertiesBar - Horizontal property editor for markdown blocks
 * 
 * Displays: Markdown Editor, Fill Color, Stroke Color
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
            {/* Markdown Editor */}
            <div className="flex items-center gap-2">
                <MarkdownEditPopover
                    value={content}
                    onChange={handleContentChange}
                />
            </div>

            {/* Fill Color */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Fill:</Label>
                <div className="flex items-center gap-1">
                    <ColorPicker
                        id="markdown-fill"
                        value={fillColor}
                        onChange={handleFillChange}
                    />
                    <Input
                        value={fillColor}
                        onChange={(e) => handleFillChange(e.target.value)}
                        placeholder="#FFFFFF"
                        className="text-sm font-mono w-24 h-8"
                    />
                </div>
            </div>

            {/* Stroke Color */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Stroke:</Label>
                <div className="flex items-center gap-1">
                    <ColorPicker
                        id="markdown-stroke"
                        value={strokeColor}
                        onChange={handleStrokeChange}
                    />
                    <Input
                        value={strokeColor}
                        onChange={(e) => handleStrokeChange(e.target.value)}
                        placeholder="#E5E7EB"
                        className="text-sm font-mono w-24 h-8"
                    />
                </div>
            </div>
        </>
    );
}
