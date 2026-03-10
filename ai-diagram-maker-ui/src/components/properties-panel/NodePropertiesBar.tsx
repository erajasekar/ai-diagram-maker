"use client";

import React, { useState, useEffect } from 'react';
import { D2Code, updateMarkdownContent, updateCodeBlockContent } from '@/lib/d2-document';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Paintbrush, Square, Rows3, Layout } from 'lucide-react';
import { ColorPickerPopover } from './popovers/ColorPickerPopover';
import { ShapeSelectPopover } from './popovers/ShapeSelectPopover';
import { StrokeWidthPopover } from './popovers/StrokeWidthPopover';
import { MarkdownEditDialog } from './dialogs/MarkdownEditDialog';
import { LabelEditDialog } from './dialogs/LabelEditDialog';
import { CodeBlockEditDialog } from './dialogs/CodeBlockEditDialog';
import type { NodePropertiesBarProps } from './types';
import type { D2Node } from '@/lib/d2-parser/types';
import { getNodeStyleUiMeta, resolveNodeStyleColors } from '@/lib/utils/bottom-panel-utils';
import { usePropertySave } from './usePropertySave';
import {
  LABEL_INPUT_CLASS,
  LABEL_PLACEHOLDER,
  INPUT_CLASS,
  TOOLTIP_CONTENT_CLASS,
  LABEL_LONG_CHAR_THRESHOLD,
  clampStrokeWidth,
} from './constants';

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
  toolbarMiddle,
  toolbarLeft,
  toolbarIconGroup,
  toolbarAfterShape,
  toolbarContainerGroup,
  toolbarEnd,
  embeddedTriggerVariant,
}: NodePropertiesBarProps) {
  const nodeData = element.data as D2Node;
  const hasMarkdownLabel = !!nodeData.markdownContent && !nodeData.codeBlockLanguage;
  const hasCodeBlockLabel = !!nodeData.codeBlockLanguage;
  const initialLabelValue = hasMarkdownLabel || hasCodeBlockLabel
    ? (nodeData.markdownContent ?? '')
    : (nodeData.label || '');
  const initialShape = nodeData.shape || 'rectangle';
  const initialColors = resolveNodeStyleColors(
    initialShape,
    nodeData.style?.fill,
    nodeData.style?.stroke
  );
  
  // Local state for immediate UI updates
  const [label, setLabel] = useState(initialLabelValue);
  const [shape, setShape] = useState(initialShape);
  const [fillColor, setFillColor] = useState(initialColors.fill);
  const [strokeColor, setStrokeColor] = useState(initialColors.stroke);
  const [strokeWidth, setStrokeWidth] = useState(() => {
    const sw = nodeData.style?.strokeWidth;
    return String(clampStrokeWidth(typeof sw === 'boolean' ? 1 : (sw ?? 1)));
  });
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
    const nextLabel = nodeData.markdownContent ?? nodeData.label ?? '';
    setLabel(nextLabel);
    setShape(nextShape);
    setFillColor(nextColors.fill);
    setStrokeColor(nextColors.stroke);
    const sw = nodeData.style?.strokeWidth;
    setStrokeWidth(String(clampStrokeWidth(typeof sw === 'boolean' ? 1 : (sw ?? 1))));
  }, [element.id]);

    const debouncedSave = usePropertySave(d2Code, blockInfo, onCodeUpdate);

    // Property change handlers
    const handleLabelChange = (value: string) => {
        setLabel(value);
        if (hasMarkdownLabel) {
            const lines = d2Code.split('\n');
            updateMarkdownContent(lines, blockInfo.startLine, blockInfo.endLine, value);
            onCodeUpdate(lines.join('\n'));
        } else if (hasCodeBlockLabel && nodeData.codeBlockLanguage) {
            const lines = d2Code.split('\n');
            updateCodeBlockContent(
                lines,
                blockInfo.startLine,
                blockInfo.endLine,
                nodeData.codeBlockLanguage,
                value
            );
            onCodeUpdate(lines.join('\n'));
        } else {
            debouncedSave('label', value);
        }
    };

    const handleCodeBlockChange = (content: string, newLanguage?: string) => {
        setLabel(content);
        const lines = d2Code.split('\n');
        updateCodeBlockContent(
            lines,
            blockInfo.startLine,
            blockInfo.endLine,
            nodeData.codeBlockLanguage ?? 'go',
            content,
            newLanguage
        );
        onCodeUpdate(lines.join('\n'));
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
            {/* 1. Grip */}
            {toolbarLeft !== undefined && toolbarLeft}

            {/* 2. Label */}
            <div className={LABEL_INPUT_CLASS}>
                {hasCodeBlockLabel ? (
                    <CodeBlockEditDialog
                        value={label}
                        language={nodeData.codeBlockLanguage ?? 'go'}
                        onChange={handleCodeBlockChange}
                        previewLabel={nodeData.codeBlockLanguage}
                    />
                ) : hasMarkdownLabel ? (
                    <MarkdownEditDialog
                        value={label}
                        onChange={handleLabelChange}
                    />
                ) : label.length > LABEL_LONG_CHAR_THRESHOLD ? (
                    <LabelEditDialog
                        value={label}
                        onChange={handleLabelChange}
                    />
                ) : (
                    <Input
                        value={label}
                        onChange={(e) => handleLabelChange(e.target.value)}
                        placeholder={LABEL_PLACEHOLDER}
                        className={INPUT_CLASS}
                    />
                )}
            </div>

            {/* 3. Icon group (add, delete, change) */}
            {toolbarIconGroup && toolbarIconGroup}

            {/* Divider after icon group */}
            {toolbarIconGroup && (shouldShowShapeSelector || toolbarAfterShape || toolbarContainerGroup || toolbarEnd) && (
                <div className="w-px self-stretch min-h-6 bg-border mx-1" aria-hidden />
            )}

            {/* 4. Shape + shadow/animate (toolbarAfterShape) */}
            {shouldShowShapeSelector && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div>
                            <ShapeSelectPopover
                                value={shape}
                                onChange={handleShapeChange}
                                hideImageShape={!nodeData?.icon}
                                triggerVariant={embeddedTriggerVariant}
                            />
                        </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                        <p className="font-medium">Shape</p>
                    </TooltipContent>
                </Tooltip>
            )}
            {toolbarAfterShape && toolbarAfterShape}

            {/* Divider after shape group */}
            {(shouldShowShapeSelector || toolbarAfterShape) && (
                <div className="w-px self-stretch min-h-6 bg-border mx-1" aria-hidden />
            )}

            {/* 5. Container group (move, remove, delete container) */}
            {toolbarContainerGroup && toolbarContainerGroup}

            {/* Divider after container group */}
            {toolbarContainerGroup && (
                <div className="w-px self-stretch min-h-6 bg-border mx-1" aria-hidden />
            )}

            {/* 6. Fill color */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <div>
                        <ColorPickerPopover
                            value={fillColor}
                            onChange={handleFillChange}
                            label={styleUiMeta.fillLabel}
                            icon={<Paintbrush className="h-4 w-4" />}
                            triggerVariant={embeddedTriggerVariant}
                        />
                    </div>
                </TooltipTrigger>
                <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                    <p className="font-medium">{styleUiMeta.fillLabel} color</p>
                </TooltipContent>
            </Tooltip>

            {/* Stroke/Border color */}
            <Tooltip>
                <TooltipTrigger asChild>
                    <div>
                        <ColorPickerPopover
                            value={strokeColor}
                            onChange={handleStrokeChange}
                            label={`${styleUiMeta.strokeLabel} Color`}
                            icon={<StrokeIcon className="h-4 w-4" />}
                            triggerVariant={embeddedTriggerVariant}
                        />
                    </div>
                </TooltipTrigger>
                <TooltipContent side="top" className={TOOLTIP_CONTENT_CLASS}>
                    <p className="font-medium">{styleUiMeta.strokeLabel} Color</p>
                </TooltipContent>
            </Tooltip>

            {/* Width */}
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

            {/* 7. Delete node (end) */}
            {toolbarEnd && toolbarEnd}
        </>
    );
}
