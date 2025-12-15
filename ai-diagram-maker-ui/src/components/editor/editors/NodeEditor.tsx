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
    diagramType?: string;
}
export function NodeEditor({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram, diagramType }: NodeEditorProps) {
    const node = element.data as D2Node;
    // Always use default style for synthetic sequence nodes if style is missing or empty
    const isSyntheticSequence = isSequenceDiagram && (!node.style || Object.keys(node.style).length === 0);
    const defaultStyle = { fill: '#FFFFFF', stroke: '#000000', 'stroke-width': 1 };
    const style = isSyntheticSequence ? defaultStyle : (node.style || {});
    // Field editors for class/uml diagrams
    const diagramIsClass = diagramType === 'class';
    // For class/uml diagrams, default heading fill to black and body (stroke) to white unless explicitly set
    const displayStyle = diagramIsClass
        ? { ...style, fill: style.fill ?? '#000000', stroke: style.stroke ?? '#FFFFFF' }
        : style;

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

    // Fallback: also treat structured diagrams as potential class diagrams when fields exist
    const hasFields = Array.isArray(node.fields) && node.fields.length > 0;

    const updateField = (index: number, updates: Partial<import('@/lib/d2-parser/types').D2Field>) => {
        const updatedFields = [...(node.fields || [])];
        updatedFields[index] = { ...updatedFields[index], ...updates } as any;
        updateNode({ fields: updatedFields });
    };

    const allFields = node.fields || [];
    const fieldsWithIndex = allFields.map((f, i) => ({ f, i }));
    const attributes = fieldsWithIndex
        .filter(({ f }) => !String(f.name).trim().endsWith('()'))
        // Exclude fields that are actually the label or id (some sources emit label as a pseudo-field)
        .filter(({ f }) => {
            const raw = String(f.name || '');
            const stripped = raw.replace(/^[+\-#]/, '').replace(/\(\)$/, '').trim();
            return stripped !== (node.label || '') && stripped !== node.id;
        });

    const methods = fieldsWithIndex.filter(({ f }) => String(f.name).trim().endsWith('()'));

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
                        // Allow editing shape for class/uml diagrams even when diagram is structured
                        disabled={isStructuredDiagram && diagramType !== 'class'}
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
                    label={diagramIsClass ? 'Body Stroke Width' : 'Stroke Width'}
                    type="number"
                    value={String(style['stroke-width'] ?? '1')}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder="1"
                    // enable stroke width for class/uml diagrams
                    disabled={isStructuredDiagram && diagramType !== 'class'}
                />
            </StyleSection>

            {/* Class/UML fields (attributes & methods) */}
            {(diagramIsClass || (isStructuredDiagram && hasFields)) && (
                <div className="mt-4 space-y-3">
                    <h3 className="text-sm font-semibold text-foreground/80">Attributes</h3>
                    {attributes.length === 0 && (<p className="text-xs text-muted-foreground">No attributes found.</p>)}
                    {attributes.map(({ f, i }, idx) => (
                        <div key={`attr-${idx}`} className="space-y-2 border rounded p-2">
                            <FormField id={`attr-name-${idx}`} label={`Attribute ${idx + 1}`} value={String(f.name || '')} onChange={(v) => updateField(i, { name: v })} />
                        </div>
                    ))}

                    <h3 className="text-sm font-semibold text-foreground/80">Methods</h3>
                    {methods.length === 0 && (<p className="text-xs text-muted-foreground">No methods found.</p>)}
                    {methods.map(({ f, i }, idx) => (
                        <div key={`mth-${idx}`} className="space-y-2 border rounded p-2">
                            <FormField id={`method-name-${idx}`} label={`Method ${idx + 1}`} value={String(f.name || '')} onChange={(v) => updateField(i, { name: v })} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
