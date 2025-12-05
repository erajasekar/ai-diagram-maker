/**
 * Node Editor - Edit D2 nodes/shapes
 */

"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, SelectField, StyleSection, SimpleInputField } from './components/FormFields';
import { FieldList } from './components/FieldList';
import { POSITION_OPTIONS } from './constants';

interface NodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
}

export function NodeEditor({ element, onChange, isStructuredDiagram }: NodeEditorProps) {
    const node = element.data as D2Node;

    const updateNode = (updates: Partial<D2Node>) => {
        onChange({
            ...element,
            data: {
                ...node,
                ...updates
            }
        });
    };

    const updateStyle = (key: string, value: string) => {
        updateNode({
            style: {
                ...node.style,
                [key]: value
            }
        });
    };

    return (
        <div className="space-y-4">
            <FormField
                id="node-id"
                label="Node ID"
                value={node.id}
                onChange={(value) => updateNode({ id: value })}
                disabled={isStructuredDiagram}
            />

            <div className="space-y-2">
                <label htmlFor="node-shape" className="text-xs font-medium block">
                    Shape
                </label>
                <Select
                    value={node.shape || 'rectangle'}
                    onValueChange={(value) => updateNode({ shape: value })}
                    disabled={isStructuredDiagram}
                >
                    <SelectTrigger id="node-shape" className="text-sm">
                        <SelectValue placeholder="Select shape" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                        {D2_SHAPES.map((shape) => (
                            <SelectItem key={shape} value={shape} className="flex items-center gap-2">
                                <img
                                    src={`/shapes/${shape}.svg`}
                                    alt={shape}
                                    style={{ width: 24, height: 24, objectFit: 'contain', background: '#fff', borderRadius: 4, border: '1px solid #eee' }}
                                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                                <span>{shape}</span>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <FormField
                id="node-label"
                label="Label"
                value={node.label || ''}
                onChange={(value) => updateNode({ label: value })}
                placeholder="Optional label text"
                disabled={isStructuredDiagram}
            />

            <SelectField
                id="node-near"
                label="Position (near)"
                value={node.near || 'none'}
                onChange={(value) => updateNode({ near: value === 'none' ? undefined : value })}
                options={POSITION_OPTIONS}
                placeholder="Select position"
                disabled={isStructuredDiagram}
            />

            <Separator />

            <StyleSection>
                <ColorPickerField
                    id="style-fill"
                    label="Fill Color"
                    value={node.style?.fill || ''}
                    onChange={(value) => updateStyle('fill', value)}
                />

                <ColorPickerField
                    id="style-stroke"
                    label="Stroke Color"
                    value={node.style?.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder="#000000"
                />

                <SimpleInputField
                    id="style-stroke-width"
                    label="Stroke Width"
                    type="number"
                    value={String(node.style?.['stroke-width'] || '')}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder="1"
                    disabled={isStructuredDiagram}
                />
            </StyleSection>

            {(node.shape === 'sql_table' || node.shape === 'class' || (node.fields && node.fields.length > 0)) && (
                <FieldList
                    fields={node.fields || []}
                    onFieldsChange={(fields) => updateNode({ fields })}
                    isStructuredDiagram={isStructuredDiagram}
                />
            )}
        </div>
    );
}
