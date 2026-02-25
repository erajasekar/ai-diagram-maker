"use client";

import React, { useState, useEffect } from 'react';
import { D2Code } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { ShapeSelectPopover } from './popovers/ShapeSelectPopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import type { PropertiesBarProps } from './types';
import type { D2Node } from '@/lib/d2-parser/types';

/**
 * NodePropertiesBar - Horizontal property editor for nodes
 * 
 * Displays: Label, Shape, Fill Color, Stroke Color, Stroke Width
 * All changes are auto-saved after 500ms debounce
 */
export function NodePropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
}: PropertiesBarProps) {
    const nodeData = element.data as D2Node;

    // Local state for immediate UI updates
    const [label, setLabel] = useState(nodeData.label || '');
    const [shape, setShape] = useState(nodeData.shape || 'rectangle');
    const [fillColor, setFillColor] = useState(nodeData.style?.fill || '');
    const [strokeColor, setStrokeColor] = useState(nodeData.style?.stroke || '');
    const [strokeWidth, setStrokeWidth] = useState(
        nodeData.style?.strokeWidth?.toString() || '1'
    );

    // Reset local state when element changes
    useEffect(() => {
        setLabel(nodeData.label || '');
        setShape(nodeData.shape || 'rectangle');
        setFillColor(nodeData.style?.fill || '');
        setStrokeColor(nodeData.style?.stroke || '');
        setStrokeWidth(nodeData.style?.strokeWidth?.toString() || '1');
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
    const handleLabelChange = (value: string) => {
        setLabel(value);
        debouncedSave('label', value);
    };

    const handleShapeChange = (value: string) => {
        setShape(value);
        const d2 = D2Code.parse(d2Code);
        const selector = d2.at(blockInfo.startLine, blockInfo.endLine);
        selector.set('shape', value);
        onCodeUpdate(d2.toString());
    };

    const handleFillChange = (value: string) => {
        setFillColor(value);
        debouncedSave('style.fill', value);
    };

    const handleStrokeChange = (value: string) => {
        setStrokeColor(value);
        debouncedSave('style.stroke', value);
    };

    const handleStrokeWidthChange = (value: string) => {
        setStrokeWidth(value);
        debouncedSave('style.stroke-width', value);
    };

    return (
        <>
            {/* Label Input */}
            <div className="flex items-center gap-2 min-w-[200px]">
                <Label className="text-xs whitespace-nowrap">Label:</Label>
                <Input
                    value={label}
                    onChange={(e) => handleLabelChange(e.target.value)}
                    placeholder="Enter label"
                    className="text-sm h-8"
                />
            </div>

            {/* Shape Selector */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Shape:</Label>
                <ShapeSelectPopover
                    value={shape}
                    onChange={handleShapeChange}
                />
            </div>

            {/* Fill Color */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Fill:</Label>
                <div className="flex items-center gap-1">
                    <ColorPicker
                        id="node-fill"
                        value={fillColor}
                        onChange={handleFillChange}
                    />
                    <Input
                        value={fillColor}
                        onChange={(e) => handleFillChange(e.target.value)}
                        placeholder="#1E3A5F"
                        className="text-sm font-mono w-24 h-8"
                    />
                </div>
            </div>

            {/* Stroke Color */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Stroke:</Label>
                <div className="flex items-center gap-1">
                    <ColorPicker
                        id="node-stroke"
                        value={strokeColor}
                        onChange={handleStrokeChange}
                    />
                    <Input
                        value={strokeColor}
                        onChange={(e) => handleStrokeChange(e.target.value)}
                        placeholder="#60A5FA"
                        className="text-sm font-mono w-24 h-8"
                    />
                </div>
            </div>

            {/* Stroke Width */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Width:</Label>
                <StrokeWidthPopover
                    value={strokeWidth}
                    onChange={handleStrokeWidthChange}
                />
            </div>
        </>
    );
}
