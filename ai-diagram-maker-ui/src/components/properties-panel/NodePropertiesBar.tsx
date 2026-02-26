"use client";

import React, { useState, useEffect } from 'react';
import { D2Code } from '@/lib/d2-document';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Paintbrush, Square, Rows3, Layout } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { ShapeSelectPopover } from './popovers/ShapeSelectPopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import type { PropertiesBarProps } from './types';
import type { D2Node } from '@/lib/d2-parser/types';
import { getNodeStyleUiMeta, resolveNodeStyleColors } from '@/lib/utils/bottom-panel-utils';

/**
 * NodePropertiesBar - Horizontal property editor for nodes
 * 
 * Displays: Label, Shape (icon), Fill Color (icon), Stroke/Row/Body Color (icon), Stroke Width (icon)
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
  const StrokeIcon =
    styleUiMeta.strokeIcon === 'rows3' ? Rows3 :
    styleUiMeta.strokeIcon === 'layout' ? Layout : Square;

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
            {/* Label Input - Only field with visible label */}
            <div className="flex items-center gap-2 min-w-[200px]">
                <Input
                    value={label}
                    onChange={(e) => handleLabelChange(e.target.value)}
                    placeholder="Enter label"
                    className="text-sm h-8"
                />
            </div>

      {/* Shape Selector - Icon with Tooltip */}
      {shouldShowShapeSelector && (
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <ShapeSelectPopover
                value={shape}
                onChange={handleShapeChange}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="bg-primary text-primary-foreground">
            <p className="font-medium">Shape</p>
          </TooltipContent>
        </Tooltip>
      )}

      {/* Fill Color - Icon with Tooltip */}
      <Tooltip>
        <TooltipTrigger asChild>
          <div>
            <ColorPickerPopover
              value={fillColor}
              onChange={handleFillChange}
              label={styleUiMeta.fillLabel}
              icon={<Paintbrush className="h-4 w-4" />}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="bg-primary text-primary-foreground">
          <p className="font-medium">{styleUiMeta.fillLabel} color</p>
        </TooltipContent>
      </Tooltip>

      {/* Stroke/Border Color - Icon with Tooltip (Row Color for ER, Body Color for class, Stroke Color for others) */}
      <Tooltip>
        <TooltipTrigger asChild>
          <div>
            <ColorPickerPopover
              value={strokeColor}
              onChange={handleStrokeChange}
              label={`${styleUiMeta.strokeLabel} Color`}
              icon={<StrokeIcon className="h-4 w-4" />}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="bg-primary text-primary-foreground">
          <p className="font-medium">{styleUiMeta.strokeLabel} Color</p>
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
