"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { LayeredNodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import Image from 'next/image';
import { ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';
import { DEFAULT_STYLES } from './style-defaults';
import { IconShapeHint } from './components/IconShapeHint';
import { ShapeSelectItem } from './components/ShapeSelectItem';
import { shouldShowIconShapeHint } from '@/lib/services/icon-shape-utils';

export function LayeredNodeEditor({ element, onChange }: LayeredNodeEditorProps) {
    const node = element.data as D2Node;

    // Apply defaults if not set
    const nodeStyle = node.style || {};
    const defaultNodeStyle = {
        fill: nodeStyle.fill || DEFAULT_STYLES.fill,
        stroke: nodeStyle.stroke || (node.shape === 'sql_table' ? DEFAULT_STYLES.fill : DEFAULT_STYLES.stroke),
        'stroke-width': (nodeStyle['stroke-width'] ?? DEFAULT_STYLES.strokeWidth)
    };

    const updateNode = (updates: Partial<D2Node>) => {
        onChange({
            ...element,
            data: {
                ...node,
                ...updates
            }
        });
    };

    const updateNodeStyle = (key: string, value: string | number) => {
        updateNode({
            style: {
                ...node.style,
                [key]: value
            }
        });
    };

    // Check if hint should be shown using utility function
    const effectiveShape = node.shape || 'rectangle';
    const shouldShowHint = shouldShowIconShapeHint(
        !!node.icon,
        effectiveShape,
        false // Not a structured diagram for layered editor
    );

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



            <div className="space-y-2">
                <label htmlFor="node-shape" className="text-xs font-medium block">Shape</label>
                <Select
                    value={node.shape || 'rectangle'}
                    onValueChange={(value: string) => updateNode({ shape: value })}
                    disabled={node.shape === 'sql_table'}
                >
                    <SelectTrigger id="node-shape" className="text-sm">
                        <SelectValue placeholder="Select shape" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                        {D2_SHAPES.map((shape: string) => (
                            <SelectItem key={shape} value={shape}>
                                <ShapeSelectItem shape={shape} hasIcon={!!node.icon} />
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <Separator />

            <div className="space-y-3">
                <StyleSection>
                    <ColorPickerField
                        id="outer-fill"
                        label={node.shape === 'sql_table' ? 'Heading Color' : 'Fill Color'}
                        value={defaultNodeStyle.fill}
                        onChange={(value) => updateNodeStyle('fill', value)}
                        placeholder={DEFAULT_STYLES.fill}
                    />

                    <ColorPickerField
                        id="outer-stroke"
                        label={node.shape === 'sql_table' ? 'Row Color' : 'Stroke Color'}
                        value={defaultNodeStyle.stroke}
                        onChange={(value) => updateNodeStyle('stroke', value)}
                        placeholder={node.shape === 'sql_table' ? DEFAULT_STYLES.fill : DEFAULT_STYLES.stroke}
                    />

                    <SimpleInputField
                        id="outer-stroke-width"
                        label="Stroke Width"
                        type="number"
                        value={String(defaultNodeStyle['stroke-width'])}
                        onChange={(value) => updateNodeStyle('stroke-width', value)}
                        placeholder={String(DEFAULT_STYLES.strokeWidth)}
                        disabled={false}
                    />
                </StyleSection>
            </div>


        </div>
    );
}
