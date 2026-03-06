"use client";

import React, { useState, useEffect } from 'react';
import { D2Code, updateConnectionType } from '@/lib/d2-document';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Minus } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { LineStylePopover } from './popovers/LineStylePopover';
import { ArrowStylePopover } from './popovers/ArrowStylePopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import type { PropertiesBarProps } from './types';
import type { D2Connection } from '@/lib/d2-parser/types';
import { DEFAULT_STYLES } from '@/lib/d2-parser/default-styles';
import { usePropertySave } from './usePropertySave';
import { LABEL_INPUT_CLASS, LABEL_PLACEHOLDER, INPUT_CLASS, TOOLTIP_CONTENT_CLASS, clampStrokeWidth } from './constants';

/**
 * EdgePropertiesBar - Horizontal property editor for edges/connections
 * 
 * Displays: Label, Arrow Type (icon), Line Style (icon), Line Color (icon), Stroke Width (icon)
 * All changes are auto-saved after 500ms debounce
 */
export function EdgePropertiesBar({
    d2Code,
    element,
    blockInfo,
    onCodeUpdate,
    toolbarLeft,
    toolbarMiddle,
    toolbarEnd,
    embeddedTriggerVariant,
}: PropertiesBarProps) {
    const edgeData = element.data as D2Connection;
    const initialStrokeDash = typeof edgeData.style?.strokeDash === 'string'
        ? edgeData.style.strokeDash
        : edgeData.style?.strokeDash?.toString()
            || edgeData.style?.['stroke-dash']?.toString()
            || '';
    const initialStrokeColor = edgeData.style?.stroke || DEFAULT_STYLES.stroke;
    const rawStrokeWidth = edgeData.style?.strokeWidth ?? edgeData.style?.['stroke-width'] ?? DEFAULT_STYLES.strokeWidth;
    const initialStrokeWidth = String(clampStrokeWidth(
        typeof rawStrokeWidth === 'boolean' ? DEFAULT_STYLES.strokeWidth : rawStrokeWidth
    ));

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
        const rawNextStrokeWidth = edgeData.style?.strokeWidth ?? edgeData.style?.['stroke-width'] ?? DEFAULT_STYLES.strokeWidth;
        const nextStrokeWidth = String(clampStrokeWidth(
            typeof rawNextStrokeWidth === 'boolean' ? DEFAULT_STYLES.strokeWidth : rawNextStrokeWidth
        ));

        setLabel(edgeData.label || '');
        setConnectionType(edgeData.connectionType || '->');
        setStrokeDash(nextStrokeDash);
        setStrokeColor(nextStrokeColor);
        setStrokeWidth(nextStrokeWidth);
    }, [element.id]);

    const debouncedSave = usePropertySave(d2Code, blockInfo, onCodeUpdate);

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
            {/* When embedded: show grip (toolbarLeft) first so the bar can be dragged */}
            {toolbarLeft !== undefined && toolbarLeft}

            {/* Label Input - Only field with visible label */}
            <div className={LABEL_INPUT_CLASS}>
                <Input
                    value={label}
                    onChange={(e) => handleLabelChange(e.target.value)}
                    placeholder={LABEL_PLACEHOLDER}
                    className={INPUT_CLASS}
                />
            </div>

            {/* Embedded toolbar middle (animate, delete, etc.) — after label, before connection type icons */}
            {toolbarMiddle !== undefined && (
                <>
                    <div className="flex-1 min-w-2" />
                    {toolbarMiddle}
                </>
            )}

            {/* Arrow Type Selector - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ArrowStylePopover
                    value={connectionType}
                    onChange={handleConnectionTypeChange}
                    triggerVariant={embeddedTriggerVariant}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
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
                    triggerVariant={embeddedTriggerVariant}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                <p className="font-medium">Line Style</p>
              </TooltipContent>
            </Tooltip>

            {/* Line Color - Icon with Tooltip */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ColorPickerPopover
                    value={strokeColor}
                    onChange={handleStrokeChange}
                    label="Line Color"
                    icon={<Minus className="h-4 w-4" />}
                    triggerVariant={embeddedTriggerVariant}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                <p className="font-medium">Line Color</p>
              </TooltipContent>
            </Tooltip>

            {/* Stroke Width - Icon with Tooltip */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <div>
                        <StrokeWidthPopover
                            value={strokeWidth}
                            onChange={handleStrokeWidthChange}
                            triggerVariant={embeddedTriggerVariant}
                        />
                    </div>
                </TooltipTrigger>
                <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                    <p className="font-medium">Width</p>
                </TooltipContent>
            </Tooltip>

            {/* Divider before delete */}
            {toolbarEnd && (
                <div className="w-px self-stretch min-h-6 bg-border mx-1" aria-hidden />
            )}

            {/* Delete connection (end) */}
            {toolbarEnd && toolbarEnd}
        </>
    );
}
