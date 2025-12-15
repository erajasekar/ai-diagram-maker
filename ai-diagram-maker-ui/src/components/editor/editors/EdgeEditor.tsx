"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import { D2_CONNECTION_TYPES } from '@/lib/d2-parser/constants';
import { FormField, StyleSection, SimpleInputField, SelectField, ColorPickerField } from './components/FormFields';
import { CONNECTION_TYPE_LABELS, LINE_STYLE_OPTIONS } from './constants';
import { useState, useEffect } from 'react';

interface EdgeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export function EdgeEditor({ element, onChange, isStructuredDiagram = false, isSequenceDiagram = false, isLayerDiagram = false, diagramType }: EdgeEditorProps) {
    const edge = element.data as D2Connection;

    // Local state to ensure UI reflects external updates to `element` (e.g., after saving code)
    const [localEdge, setLocalEdge] = useState<D2Connection>(() => ({ ...edge, style: { ...(edge.style || {}) } }));

    useEffect(() => {
        setLocalEdge({ ...edge, style: { ...(edge.style || {}) } });
    }, [edge]);

    const updateEdge = (updates: Partial<D2Connection>) => {
        const updated: D2Connection = {
            ...localEdge,
            ...updates,
            style: {
                ...(localEdge.style || {}),
                ...(updates.style || {})
            }
        };
        setLocalEdge(updated);
        onChange({
            ...element,
            data: updated
        });
    };

    const updateStyle = (key: string, value: string) => {
        const numericKeys = ['stroke-width', 'stroke-dash'];
        const coercedValue: string | number = numericKeys.includes(key) && !isNaN(Number(value)) ? Number(value) : value;

        updateEdge({
            style: {
                ...localEdge.style,
                [key]: coercedValue
            }
        });
    };

    const isER = diagramType === 'erd';
    const isStructured = isStructuredDiagram || diagramType === 'class';
    // For class diagrams, allow editing connection type/label and styles.
    const structuredExceptER = isStructured && !isER && diagramType !== 'class';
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
                    value={localEdge.connectionType}
                    onValueChange={(value) => updateEdge({ connectionType: value as typeof edge.connectionType })}
                    disabled={structuredExceptER}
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
                value={localEdge.label || ''}
                onChange={(value) => updateEdge({ label: value })}
                placeholder="e.g., 1:N, uses, contains"
                disabled={structuredExceptER}
            />

            {(isER || !isStructured || diagramType === 'class') && (
                <>
                    <Separator />

                    <StyleSection title="Connection Styles">
                        <ColorPickerField
                            id="edge-stroke"
                            label="Line Color"
                            value={localEdge.style?.stroke || '#000000'}
                            onChange={(value) => updateStyle('stroke', value)}
                            placeholder="#000000"
                        />

                        <SelectField
                            id="edge-stroke-dash"
                            label="Line Style"
                            value={String(localEdge.style?.['stroke-dash'] || '0')}
                            onChange={(value) => updateStyle('stroke-dash', value)}
                            options={LINE_STYLE_OPTIONS}
                            placeholder="Select line style"
                            disabled={structuredExceptER}
                        />

                        <SimpleInputField
                            id="edge-stroke-width"
                            label="Line Stroke Width"
                            type="number"
                            value={String(localEdge.style?.['stroke-width'] ?? 1)}
                            onChange={(value) => updateStyle('stroke-width', value)}
                            placeholder="1"
                            disabled={false}
                        />
                    </StyleSection>
                </>
            )}
        </div>
    );
}
