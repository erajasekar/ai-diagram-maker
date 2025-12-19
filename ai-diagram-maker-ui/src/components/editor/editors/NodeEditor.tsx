"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { NodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';
export function NodeEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, diagramType }: NodeEditorProps) {
    const node = element.data as D2Node;
    // Always use default style for synthetic sequence nodes if style is missing or empty
    const isSyntheticSequence = isSequenceDiagram && (!node.style || Object.keys(node.style).length === 0);
    const defaultStyle = { fill: '#d2dbfd', stroke: '#000000', 'stroke-width': 1 };
    const style = isSyntheticSequence ? defaultStyle : (node.style || {});
    // Field editors for class/uml diagrams
    const diagramIsClass = diagramType === 'class';
    // For class/uml diagrams, default heading fill to black and body (stroke) to white unless explicitly set
    const displayStyle = diagramIsClass
        ? { ...style, fill: style.fill ?? '#000000', stroke: style.stroke ?? '#FFFFFF' }
        : style;

    // For sequence diagrams, ensure shape is always set to rectangle if missing
    const effectiveShape = isSequenceDiagram && !node.shape ? 'rectangle' : node.shape;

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


            {(effectiveShape || isSequenceDiagram) && (
                <div className="space-y-2">
                    <label htmlFor="node-shape" className="text-xs font-medium block">
                        Shape
                    </label>
                    <Select
                        value={effectiveShape || 'rectangle'}
                        onValueChange={(value) => updateNode({ shape: value })}
                        // Disable shape editing for structured diagrams, class diagrams, and ER diagrams
                        disabled={Boolean(isStructuredDiagram) || diagramType === 'class' || diagramType === 'erd'}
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
                // Allow editing label for class/uml diagrams even when diagram is structured
                disabled={isStructuredDiagram && diagramType !== 'class'}
            />

            <Separator />

            <StyleSection>
                <ColorPickerField
                    id="style-fill"
                    label={diagramIsClass ? 'Heading Color' : 'Fill Color'}
                    value={displayStyle.fill || ''}
                    onChange={(value) => updateStyle('fill', value)}
                    placeholder={diagramIsClass ? '#000000' : '#FFFFFF'}
                />

                <ColorPickerField
                    id="style-stroke"
                    label={diagramIsClass ? 'Body Color' : 'Stroke Color'}
                    value={displayStyle.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder={diagramIsClass ? '#FFFFFF' : '#000000'}
                />

                <SimpleInputField
                    id="style-stroke-width"
                    label={diagramIsClass ? 'Stroke Width' : 'Stroke Width'}
                    type="number"
                    value={String(style['stroke-width'] ?? '1')}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder="1"
                    // enable stroke width for class/uml diagrams
                    disabled={isStructuredDiagram && diagramType !== 'class'}
                />
            </StyleSection>


        </div>
    );
}
