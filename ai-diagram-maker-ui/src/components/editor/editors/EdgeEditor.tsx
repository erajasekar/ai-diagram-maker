/**
 * Edge Editor - Edit D2 connections/edges
 */

"use client";

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import { D2_CONNECTION_TYPES } from '@/lib/d2-parser/constants';

interface EdgeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function EdgeEditor({ element, onChange }: EdgeEditorProps) {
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
            {/* Source */}
            <div className="space-y-2">
                <Label htmlFor="edge-source" className="text-xs font-medium">
                    Source
                </Label>
                <Input
                    id="edge-source"
                    value={edge.source}
                    onChange={(e) => updateEdge({ source: e.target.value })}
                    className="text-sm font-mono"
                />
            </div>

            {/* Connection Type */}
            <div className="space-y-2">
                <Label htmlFor="edge-type" className="text-xs font-medium">
                    Connection Type
                </Label>
                <Select
                    value={edge.connectionType}
                    onValueChange={(value) => updateEdge({ connectionType: value as typeof edge.connectionType })}
                >
                    <SelectTrigger id="edge-type" className="text-sm font-mono">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {D2_CONNECTION_TYPES.map((type) => (
                            <SelectItem key={type} value={type} className="font-mono">
                                {type === '--' && '-- (Undirected)'}
                                {type === '->' && '-> (Forward)'}
                                {type === '-->' && '--> (Double Forward)'}
                                {type === '<-' && '<- (Backward)'}
                                {type === '<--' && '<-- (Double Backward)'}
                                {type === '<->' && '<-> (Bidirectional)'}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Target */}
            <div className="space-y-2">
                <Label htmlFor="edge-target" className="text-xs font-medium">
                    Target
                </Label>
                <Input
                    id="edge-target"
                    value={edge.target}
                    onChange={(e) => updateEdge({ target: e.target.value })}
                    className="text-sm font-mono"
                />
            </div>

            {/* Label */}
            <div className="space-y-2">
                <Label htmlFor="edge-label" className="text-xs font-medium">
                    Label
                </Label>
                <Input
                    id="edge-label"
                    value={edge.label || ''}
                    onChange={(e) => updateEdge({ label: e.target.value })}
                    placeholder="e.g., 1:N, uses, contains"
                    className="text-sm"
                />
            </div>

            <Separator />

            {/* Styles */}
            <div className="space-y-3">
                <Label className="text-xs font-medium">Connection Styles</Label>

                {/* Stroke Color */}
                <div className="space-y-2">
                    <Label htmlFor="edge-stroke" className="text-xs text-muted-foreground">
                        Line Color
                    </Label>
                    <Input
                        id="edge-stroke"
                        value={edge.style?.stroke || ''}
                        onChange={(e) => updateStyle('stroke', e.target.value)}
                        placeholder="#000000"
                        className="text-sm font-mono"
                    />
                </div>

                {/* Stroke Width */}
                <div className="space-y-2">
                    <Label htmlFor="edge-stroke-width" className="text-xs text-muted-foreground">
                        Line Width
                    </Label>
                    <Input
                        id="edge-stroke-width"
                        type="number"
                        value={edge.style?.['stroke-width'] || ''}
                        onChange={(e) => updateStyle('stroke-width', e.target.value)}
                        placeholder="1"
                        min="1"
                        max="10"
                        className="text-sm"
                    />
                </div>

                {/* Stroke Dash */}
                <div className="space-y-2">
                    <Label htmlFor="edge-stroke-dash" className="text-xs text-muted-foreground">
                        Line Style (dash)
                    </Label>
                    <Input
                        id="edge-stroke-dash"
                        type="number"
                        value={edge.style?.['stroke-dash'] || ''}
                        onChange={(e) => updateStyle('stroke-dash', e.target.value)}
                        placeholder="0 (solid)"
                        className="text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                        0 = solid, 5 = dashed, 3 = dotted
                    </p>
                </div>
            </div>

            {/* Connection Info */}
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
