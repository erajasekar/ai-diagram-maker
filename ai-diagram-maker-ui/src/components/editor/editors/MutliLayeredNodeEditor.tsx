"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { LayeredNodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';

export function LayeredNodeEditor({ element, onChange }: LayeredNodeEditorProps) {
    const node = element.data as D2Node;

    // Apply defaults if not set
    const outerStyle = node.style || {};
    const defaultOuterStyle = {
        fill: outerStyle.fill || '#FFFFFF',
        stroke: outerStyle.stroke || (node.shape === 'sql_table' ? '#FFFFFF' : '#000000'),
        'stroke-width': (outerStyle['stroke-width'] ?? 1)
    };

    // Get nested children (if any)
    const children = node.nestedChildren || [];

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



    return (
        <div className="space-y-4">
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
                            <SelectItem key={shape} value={shape} className="flex items-center gap-2">
                                <img src={`/shapes/${shape}.svg`} alt={shape} style={{ width: 24, height: 24, objectFit: 'contain', background: '#fff', borderRadius: 4, border: '1px solid #eee' }} onError={(e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none'; }} />
                                <span>{shape}</span>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <Separator />

            <div className="space-y-3">
                <StyleSection>
                    <ColorPickerField id="outer-fill" label={node.shape === 'sql_table' ? 'Heading Color' : 'Fill Color'} value={defaultOuterStyle.fill} onChange={(value) => updateOuterStyle('fill', value)} placeholder="#FFFFFF" />

                    <ColorPickerField id="outer-stroke" label={node.shape === 'sql_table' ? 'Row Color' : 'Stroke Color'} value={defaultOuterStyle.stroke} onChange={(value) => updateOuterStyle('stroke', value)} placeholder={node.shape === 'sql_table' ? '#FFFFFF' : '#000000'} />

                    <SimpleInputField id="outer-stroke-width" label="Stroke Width" type="number" value={String(defaultOuterStyle['stroke-width'])} onChange={(value) => updateOuterStyle('stroke-width', value)} placeholder="1" disabled={false} />
                </StyleSection>
            </div>


        </div>
    );
}
