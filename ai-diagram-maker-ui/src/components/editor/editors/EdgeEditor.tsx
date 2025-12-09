/**
 * Edge Editor - Edit D2 connections/edges
 */

"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import { D2_CONNECTION_TYPES } from '@/lib/d2-parser/constants';
import { FormField, StyleSection, SimpleInputField, SelectField, ColorPickerField } from './components/FormFields';
import { CONNECTION_TYPE_LABELS, LINE_STYLE_OPTIONS } from './constants';

interface EdgeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export function EdgeEditor({ element, onChange, isStructuredDiagram = false, isSequenceDiagram = false, isLayerDiagram = false }: EdgeEditorProps) {
    // Add diagramType to destructuring
    const { diagramType } = arguments[0];
    const edge = element.data as D2Connection;

    const updateEdge = (updates: Partial<D2Connection>) => {
        onChange({
            ...element,
            data: {
                ...edge,
                ...updates
            }
        });
    };

    const updateStyle = (key: string, value: string) => {
        // Coerce numeric stroke-related properties to numbers so parser/generator
        // remain consistent (parser converts numeric strings to numbers).
        const numericKeys = ['stroke-width', 'stroke-dash'];
        const coercedValue: any = numericKeys.includes(key) && !isNaN(Number(value)) ? Number(value) : value;

        updateEdge({
            style: {
                ...edge.style,
                [key]: coercedValue
            }
        });
    };

    const isERDDiagram = diagramType === 'erd';
    return (
        <div className="space-y-4">
            <FormField
                id="edge-source"
                label="Source"
                value={edge.source}
                onChange={(value) => updateEdge({ source: value })}
                className="text-sm font-mono"
                disabled={true}
            />

            <div className="space-y-2">
                <label htmlFor="edge-type" className="text-xs font-medium block">
                    Connection Type
                </label>
                <Select
                    value={edge.connectionType}
                    onValueChange={(value) => updateEdge({ connectionType: value as typeof edge.connectionType })}
                    disabled={isStructuredDiagram}
                >
                    <SelectTrigger id="edge-type" className="text-sm font-mono">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {D2_CONNECTION_TYPES.map((type) => (
                            <SelectItem key={type} value={type} className="font-mono">
                                {CONNECTION_TYPE_LABELS[type] || type}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <FormField
                id="edge-target"
                label="Target"
                value={edge.target}
                onChange={(value) => updateEdge({ target: value })}
                className="text-sm font-mono"
                disabled={true}
            />

            <FormField
                id="edge-label"
                label="Label"
                value={edge.label || ''}
                onChange={(value) => updateEdge({ label: value })}
                placeholder="e.g., 1:N, uses, contains"
                disabled={isStructuredDiagram}
            />

            {!isSequenceDiagram && !isERDDiagram && (
                <>
                    <Separator />

                    <StyleSection title="Connection Styles">
                        {!isLayerDiagram && (
                            <ColorPickerField
                                id="edge-stroke"
                                label="Line Color"
                                value={edge.style?.stroke || '#000000'}
                                onChange={(value) => updateStyle('stroke', value)}
                                placeholder="#000000"
                            />
                        )}

                        {!isLayerDiagram && (
                            <SelectField
                                id="edge-stroke-dash"
                                label="Line Style"
                                value={String(edge.style?.['stroke-dash'] || '0')}
                                onChange={(value) => updateStyle('stroke-dash', value)}
                                options={LINE_STYLE_OPTIONS}
                                placeholder="Select line style"
                                disabled={isStructuredDiagram}
                            />
                        )}
                    </StyleSection>
                </>
            )}
        </div>
    );
}
