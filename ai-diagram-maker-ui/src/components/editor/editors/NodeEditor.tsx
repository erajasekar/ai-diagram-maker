"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';

interface NodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
}
export function NodeEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram }: NodeEditorProps) {
    const node = element.data as D2Node;
    // Always use default style for synthetic sequence nodes if style is missing or empty
    const isSyntheticSequence = isSequenceDiagram && (!node.style || Object.keys(node.style).length === 0);
    const defaultStyle = { fill: '#FFFFFF', stroke: '#000000', 'stroke-width': 1 };
    const style = isSyntheticSequence ? defaultStyle : (node.style || {});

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
                disabled={true}
            />

            {node.shape && (
                <div className="space-y-2">
                    <label htmlFor="node-shape" className="text-xs font-medium block">
                        Shape
                    </label>
                    <Select
                        value={node.shape}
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
            )}

            <FormField
                id="node-label"
                label="Label"
                value={node.label || ''}
                onChange={(value) => updateNode({ label: value, labelExplicit: true })}
                placeholder="Optional label text"
                disabled={isStructuredDiagram}
            />

            <Separator />

            <StyleSection>
                <ColorPickerField
                    id="style-fill"
                    label="Fill Color"
                    value={style.fill || ''}
                    onChange={(value) => updateStyle('fill', value)}
                    placeholder="#FFFFFF"
                />

                <ColorPickerField
                    id="style-stroke"
                    label="Stroke Color"
                    value={style.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder="#000000"
                />

                <SimpleInputField
                    id="style-stroke-width"
                    label="Stroke Width"
                    type="number"
                    value={String(style['stroke-width'] ?? '1')}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder="1"
                    disabled={isStructuredDiagram}
                />
            </StyleSection>
        </div>
    );
}
