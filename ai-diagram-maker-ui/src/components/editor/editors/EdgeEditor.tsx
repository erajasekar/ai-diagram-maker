/**
 * Edge Editor - Edit D2 connections/edges
 */

"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import { D2_CONNECTION_TYPES } from '@/lib/d2-parser/constants';
import { FormField, StyleSection, SimpleInputField } from './components/FormFields';
import { CONNECTION_TYPE_LABELS, STROKE_DASH_HINTS } from './constants';

interface EdgeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
}

export function EdgeEditor({ element, onChange, isStructuredDiagram = false }: EdgeEditorProps) {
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
        updateEdge({
            style: {
                ...edge.style,
                [key]: value
            }
        });
    };

    return (
        <div className="space-y-4">
            <FormField
                id="edge-source"
                label="Source"
                value={edge.source}
                onChange={(value) => updateEdge({ source: value })}
                className="text-sm font-mono"
                disabled={isStructuredDiagram}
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
                disabled={isStructuredDiagram}
            />

            <FormField
                id="edge-label"
                label="Label"
                value={edge.label || ''}
                onChange={(value) => updateEdge({ label: value })}
                placeholder="e.g., 1:N, uses, contains"
                disabled={isStructuredDiagram}
            />

            <Separator />

            <StyleSection title="Connection Styles">
                <SimpleInputField
                    id="edge-stroke"
                    label="Line Color"
                    value={edge.style?.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder="#000000"
                />

                <SimpleInputField
                    id="edge-stroke-width"
                    label="Line Width"
                    type="number"
                    value={String(edge.style?.['stroke-width'] || '')}
                    onChange={(value) => updateStyle('stroke-width', value)}
                    placeholder="1"
                    min="1"
                    max="10"
                    disabled={isStructuredDiagram}
                />

                <SimpleInputField
                    id="edge-stroke-dash"
                    label="Line Style (dash)"
                    type="number"
                    value={String(edge.style?.['stroke-dash'] || '')}
                    onChange={(value) => updateStyle('stroke-dash', value)}
                    placeholder="0 (solid)"
                    helpText={`${STROKE_DASH_HINTS.solid} = solid, ${STROKE_DASH_HINTS.dashed} = dashed, ${STROKE_DASH_HINTS.dotted} = dotted`}
                    disabled={isStructuredDiagram}
                />
            </StyleSection>

            <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-xs text-muted-foreground">
                    <strong>Current Connection:</strong>
                    <br />
                    <code className="text-xs bg-background px-1 py-0.5 rounded">
                        {edge.source} {edge.connectionType} {edge.target}
                    </code>
                </p>
            </div>
        </div>
    );
}
