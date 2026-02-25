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
import { getNodeStyleUiMeta, resolveNodeStyleColors } from '@/lib/utils/bottom-panel-utils';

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
  const initialShape = nodeData.shape || 'rectangle';
  const initialColors = resolveNodeStyleColors(
    initialShape,
    nodeData.style?.fill,
    nodeData.style?.stroke
  );
  
  // Local state for immediate UI updates
  const [label, setLabel] = useState(nodeData.label || '');
  const [shape, setShape] = useState(initialShape);
  const [fillColor, setFillColor] = useState(initialColors.fill);
  const [strokeColor, setStrokeColor] = useState(initialColors.stroke);
  const [strokeWidth, setStrokeWidth] = useState(
    nodeData.style?.strokeWidth?.toString() || '1'
  );
  const styleUiMeta = getNodeStyleUiMeta(shape);
  const shouldShowShapeSelector = shape !== 'class' && shape !== 'sql_table';

    // Reset local state when element changes
  useEffect(() => {
    const nextShape = nodeData.shape || 'rectangle';
    const nextColors = resolveNodeStyleColors(
      nextShape,
      nodeData.style?.fill,
      nodeData.style?.stroke
    );

    setLabel(nodeData.label || '');
    setShape(nextShape);
    setFillColor(nextColors.fill);
    setStrokeColor(nextColors.stroke);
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
      {shouldShowShapeSelector && (
        <div className="flex items-center gap-2">
          <Label className="text-xs whitespace-nowrap">Shape:</Label>
          <ShapeSelectPopover
            value={shape}
            onChange={handleShapeChange}
          />
        </div>
      )}

      {/* Fill Color */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">{styleUiMeta.fillLabel}:</Label>
        <div className="flex items-center gap-1">
          <ColorPicker
            id="node-fill"
            value={fillColor}
            onChange={handleFillChange}
                    />
          <Input
            value={fillColor}
            onChange={(e) => handleFillChange(e.target.value)}
            placeholder={styleUiMeta.fillPlaceholder}
            className="text-sm font-mono w-24 h-8"
          />
        </div>
      </div>

      {/* Stroke Color */}
      <div className="flex items-center gap-2">
        <Label className="text-xs whitespace-nowrap">{styleUiMeta.strokeLabel}:</Label>
        <div className="flex items-center gap-1">
          <ColorPicker
            id="node-stroke"
            value={strokeColor}
            onChange={handleStrokeChange}
                    />
          <Input
            value={strokeColor}
            onChange={(e) => handleStrokeChange(e.target.value)}
            placeholder={styleUiMeta.strokePlaceholder}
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
