"use client";

import React, { useState, useEffect } from 'react';
import { D2Code } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ColorPicker } from '@/components/ui/ColorPicker';
import { LineStylePopover } from './popovers/LineStylePopover';
import { ArrowStylePopover } from './popovers/ArrowStylePopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import type { PropertiesBarProps } from './types';
import type { D2Connection } from '@/lib/d2-parser/types';

/**
 * EdgePropertiesBar - Horizontal property editor for edges/connections
 * 
 * Displays: Label, Arrow Type, Line Style, Stroke Color, Stroke Width
 * All changes are auto-saved after 500ms debounce
 */
export function EdgePropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
}: PropertiesBarProps) {
    const edgeData = element.data as D2Connection;

    // Local state for immediate UI updates
    const [label, setLabel] = useState(edgeData.label || '');
    const [connectionType, setConnectionType] = useState<string>(edgeData.connectionType || '->');
    const [strokeDash, setStrokeDash] = useState<string>(
        typeof edgeData.style?.strokeDash === 'string'
            ? edgeData.style.strokeDash
            : edgeData.style?.strokeDash?.toString() || ''
    );
    const [strokeColor, setStrokeColor] = useState(edgeData.style?.stroke || '');
    const [strokeWidth, setStrokeWidth] = useState(
        edgeData.style?.strokeWidth?.toString() || '1'
    );

    // Reset local state when element changes
    useEffect(() => {
        setLabel(edgeData.label || '');
        setConnectionType(edgeData.connectionType || '->');
        setStrokeDash(
            typeof edgeData.style?.strokeDash === 'string'
                ? edgeData.style.strokeDash
                : edgeData.style?.strokeDash?.toString() || ''
        );
        setStrokeColor(edgeData.style?.stroke || '');
        setStrokeWidth(edgeData.style?.strokeWidth?.toString() || '1');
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

    const handleConnectionTypeChange = (value: string) => {
        setConnectionType(value);
        // Connection type changes need immediate update
        // This would require modifying the edge declaration itself, not just a property
        // For now, we'll just update local state
        // TODO: Implement edge declaration transformation
    };

    const handleStrokeDashChange = (value: string) => {
        setStrokeDash(value);
        debouncedSave('style.stroke-dash', value);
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

            {/* Arrow Type Selector */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Type:</Label>
                <ArrowStylePopover
                    value={connectionType}
                    onChange={handleConnectionTypeChange}
                />
            </div>

            {/* Line Style */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Line:</Label>
                <LineStylePopover
                    value={strokeDash}
                    onChange={handleStrokeDashChange}
                />
            </div>

            {/* Stroke Color */}
            <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Stroke:</Label>
                <div className="flex items-center gap-1">
                    <ColorPicker
                        id="edge-stroke"
                        value={strokeColor}
                        onChange={handleStrokeChange}
                    />
                    <Input
                        value={strokeColor}
                        onChange={(e) => handleStrokeChange(e.target.value)}
                        placeholder="#64748B"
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
