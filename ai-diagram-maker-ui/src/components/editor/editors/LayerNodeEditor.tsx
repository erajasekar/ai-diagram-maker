"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { LayerNodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import Image from 'next/image';
import { ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';
import { LayerChildAccordion } from './components/LayerChildAccordion';
import { DEFAULT_STYLES } from './style-defaults';
import { IconShapeHint } from './components/IconShapeHint';
import { ShapeSelectItem } from './components/ShapeSelectItem';
import { calculateHintVisibility } from '@/lib/services/icon-shape-utils';

export function LayerNodeEditor({ element, onChange, d2Code }: LayerNodeEditorProps) {
    const node = element.data as D2Node;

    // Get nested children (if any)
    const children = node.nestedChildren || [];

    // Default values
    const outerStyle = node.style || {};
    const isER = node.shape === 'sql_table';
    const outerFill = outerStyle.fill || DEFAULT_STYLES.fill;
    const outerStroke = outerStyle.stroke || (isER ? DEFAULT_STYLES.fill : DEFAULT_STYLES.stroke);
    const outerStrokeWidth = outerStyle['stroke-width'] ?? DEFAULT_STYLES.strokeWidth;

    const updateNode = (updates: Partial<D2Node>) => {
        onChange({
            ...element,
            data: {
                ...node,
                ...updates
            }
        });
    };

    const updateOuterStyle = (key: string, value: string | number) => {
        updateNode({
            style: {
                ...node.style,
                [key]: value
            }
        });
    };

    const updateChild = (childIndex: number, updates: Partial<D2Node>) => {
        const updatedChildren = [...children];
        updatedChildren[childIndex] = { ...updatedChildren[childIndex], ...updates };
        updateNode({ nestedChildren: updatedChildren });
    };

    const updateChildStyle = (childIndex: number, key: string, value: string | number) => {
        if (!children || children.length === 0) return;
        const updatedChildren = [...children];
        const target = { ...(updatedChildren[childIndex] || {} as D2Node) };
        target.style = { ...(target.style || {}), [key]: value };
        updatedChildren[childIndex] = target;
        updateNode({ nestedChildren: updatedChildren });
    };

    const updateChildMarkdown = (childIndex: number, content: string) => {
        const updatedChildren = [...children];
        const existing = { ...(updatedChildren[childIndex] || {} as D2Node) };
        existing.markdownContent = content;
        // Don't update the label when markdown changes - they should be independent
        updatedChildren[childIndex] = existing;
        updateNode({ nestedChildren: updatedChildren });
    };

    // Determine if hint should be shown using utility function
    const { shouldShowHint } = calculateHintVisibility(node, d2Code);

    return (
        <div className="space-y-4">
            {/* Contextual Hint for Icon Enhancement */}
            {shouldShowHint && (
                <IconShapeHint onApply={() => updateNode({ shape: 'image' })} />
            )}

            <SimpleInputField
                id="node-label"
                label="Label"
                type="text"
                value={node.label || node.id}
                onChange={(value) => updateNode({ label: value, labelExplicit: true })}
                placeholder={node.id}
                disabled={false}
            />

            <Separator />

            {/* Outer Properties */}
            <div className="space-y-3">

                {node.shape && (
                    <div className="space-y-2">
                        <label htmlFor="outer-shape" className="text-xs font-medium block">
                            Outer Shape
                        </label>
                        <Select
                            value={node.shape || 'rectangle'}
                            onValueChange={(value) => updateNode({ shape: value })}
                            disabled={isER}
                        >
                            <SelectTrigger id="outer-shape" className="text-sm">
                                <SelectValue placeholder="Select shape" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[300px]">
                                {D2_SHAPES.map((shape) => (
                                    <ShapeSelectItem key={shape} shape={shape} hasIcon={!!node.icon} />
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}

                <StyleSection>
                    <ColorPickerField
                        id="outer-fill"
                        label="Fill Color"
                        value={String(outerFill)}
                        onChange={(value) => updateOuterStyle('fill', value)}
                        placeholder={DEFAULT_STYLES.fill}
                    />

                    <ColorPickerField
                        id="outer-stroke"
                        label="Stroke Color"
                        value={String(outerStroke)}
                        onChange={(value) => updateOuterStyle('stroke', value)}
                        placeholder={isER ? DEFAULT_STYLES.fill : DEFAULT_STYLES.stroke}
                    />

                    <SimpleInputField
                        id="outer-stroke-width"
                        label="Stroke Width"
                        type="number"
                        value={String(outerStrokeWidth)}
                        onChange={(value) => updateOuterStyle('stroke-width', value)}
                        placeholder={String(DEFAULT_STYLES.strokeWidth)}
                    />
                </StyleSection>
            </div>

            {children.length > 0 && (
                <>
                    <Separator />
                    <LayerChildAccordion
                        items={children}
                        parentNodeId={node.id}
                        onUpdate={updateChild}
                        onStyleUpdate={updateChildStyle}
                        onMarkdownUpdate={updateChildMarkdown}
                        d2Code={d2Code}
                    />
                </>
            )}
        </div>
    );
}
