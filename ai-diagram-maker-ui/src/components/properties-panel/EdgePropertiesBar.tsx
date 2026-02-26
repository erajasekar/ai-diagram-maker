"use client";

import React, { useState, useEffect } from 'react';
import { D2Code, updateConnectionType } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Blend } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { LineStylePopover } from './popovers/LineStylePopover';
import { ArrowStylePopover } from './popovers/ArrowStylePopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import type { PropertiesBarProps } from './types';
import type { D2Connection } from '@/lib/d2-parser/types';
import { DEFAULT_STYLES } from '@/lib/d2-parser/default-styles';

/**
 * EdgePropertiesBar - Horizontal property editor for edges/connections
 * 
 * Displays: Label, Arrow Type (icon), Line Style (icon), Border Color (icon), Stroke Width (icon)
 * All changes are auto-saved after 500ms debounce
 */
export function EdgePropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
}: PropertiesBarProps) {
    const edgeData = element.data as D2Connection;
    const initialStrokeDash = typeof edgeData.style?.strokeDash === 'string'
        ? edgeData.style.strokeDash
        : edgeData.style?.strokeDash?.toString()
            || edgeData.style?.['stroke-dash']?.toString()
            || '';
    const initialStrokeColor = edgeData.style?.stroke || DEFAULT_STYLES.stroke;
    const initialStrokeWidth = edgeData.style?.strokeWidth?.toString()
        || edgeData.style?.['stroke-width']?.toString()
        || DEFAULT_STYLES.strokeWidth.toString();

    // Local state for immediate UI updates
    const [label, setLabel] = useState(edgeData.label || '');
    const [connectionType, setConnectionType] = useState<string>(edgeData.connectionType || '->');
    const [strokeDash, setStrokeDash] = useState<string>(initialStrokeDash);
    const [strokeColor, setStrokeColor] = useState(initialStrokeColor);
    const [strokeWidth, setStrokeWidth] = useState(initialStrokeWidth);

    // Reset local state when element changes
    useEffect(() => {
        const nextStrokeDash = typeof edgeData.style?.strokeDash === 'string'
            ? edgeData.style.strokeDash
            : edgeData.style?.strokeDash?.toString()
                || edgeData.style?.['stroke-dash']?.toString()
                || '';
        const nextStrokeColor = edgeData.style?.stroke || DEFAULT_STYLES.stroke;
        const nextStrokeWidth = edgeData.style?.strokeWidth?.toString()
            || edgeData.style?.['stroke-width']?.toString()
            || DEFAULT_STYLES.strokeWidth.toString();

        setLabel(edgeData.label || '');
        setConnectionType(edgeData.connectionType || '->');
        setStrokeDash(nextStrokeDash);
        setStrokeColor(nextStrokeColor);
        setStrokeWidth(nextStrokeWidth);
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
        
        // Update connection type directly in the edge declaration
        const lines = d2Code.split('\n');
        const delta = updateConnectionType(lines, blockInfo.startLine, blockInfo.endLine, value);
        const updatedCode = lines.join('\n');
        
        onCodeUpdate(updatedCode);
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
            {/* Label Input - Only field with visible label */}
            <div className="flex items-center gap-2 min-w-[200px]">
                <Label className="text-xs whitespace-nowrap">Label:</Label>
                <Input
                    value={label}
                    onChange={(e) => handleLabelChange(e.target.value)}
                    placeholder="Enter label"
                    className="text-sm h-8"
                />
            </div>

            {/* Arrow Type Selector - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ArrowStylePopover
                    value={connectionType}
                    onChange={handleConnectionTypeChange}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Arrow Type</p>
              </TooltipContent>
            </Tooltip>

            {/* Line Style - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <LineStylePopover
                    value={strokeDash}
                    onChange={handleStrokeDashChange}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Line Style</p>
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
                    icon={<Blend className="h-4 w-4" />}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Border</p>
              </TooltipContent>
            </Tooltip>

            {/* Stroke Width - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <StrokeWidthPopover
                    value={strokeWidth}
                    onChange={handleStrokeWidthChange}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="bg-primary text-primary-foreground">
                <p className="font-medium">Width</p>
              </TooltipContent>
            </Tooltip>
        </>
    );
}
