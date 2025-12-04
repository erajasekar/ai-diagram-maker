/**
 * Node Editor - Edit D2 nodes/shapes
 */

"use client";

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ColorPicker } from '@/components/ui/ColorPicker';
import type { D2Element, D2Node, D2Field } from '@/lib/d2-parser/types';
import { D2_SHAPES, D2_CONSTRAINTS } from '@/lib/d2-parser/constants';

interface NodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function NodeEditor({ element, onChange }: NodeEditorProps) {
    const node = element.data as D2Node;
    const [newFieldName, setNewFieldName] = useState('');
    const [newFieldType, setNewFieldType] = useState('');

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

    const addField = () => {
        if (!newFieldName) return;

        const newField: D2Field = {
            name: newFieldName,
            type: newFieldType,
            range: { start: { line: 0, column: 0 }, end: { line: 0, column: 0 } }
        };

        updateNode({
            fields: [...(node.fields || []), newField]
        });

        setNewFieldName('');
        setNewFieldType('');
    };

    const removeField = (index: number) => {
        const fields = [...(node.fields || [])];
        fields.splice(index, 1);
        updateNode({ fields });
    };

    const updateField = (index: number, updates: Partial<D2Field>) => {
        const fields = [...(node.fields || [])];
        fields[index] = { ...fields[index], ...updates };
        updateNode({ fields });
    };

    return (
        <div className="space-y-4">
            {/* Node ID */}
            <div className="space-y-2">
                <Label htmlFor="node-id" className="text-xs font-medium">
                    Node ID
                </Label>
                <Input
                    id="node-id"
                    value={node.id}
                    onChange={(e) => updateNode({ id: e.target.value })}
                    className="text-sm"
                />
            </div>

            {/* Shape */}
            <div className="space-y-2">
                <Label htmlFor="node-shape" className="text-xs font-medium">
                    Shape
                </Label>
                <Select
                    value={node.shape || 'rectangle'}
                    onValueChange={(value) => updateNode({ shape: value })}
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

            {/* Label */}
            <div className="space-y-2">
                <Label htmlFor="node-label" className="text-xs font-medium">
                    Label
                </Label>
                <Input
                    id="node-label"
                    value={node.label || ''}
                    onChange={(e) => updateNode({ label: e.target.value })}
                    placeholder="Optional label text"
                    className="text-sm"
                />
            </div>

            {/* Near (positioning) */}
            <div className="space-y-2">
                <Label htmlFor="node-near" className="text-xs font-medium">
                    Position (near)
                </Label>
                <Select
                    value={node.near || 'none'}
                    onValueChange={(value) => updateNode({ near: value === 'none' ? undefined : value })}
                >
                    <SelectTrigger id="node-near" className="text-sm">
                        <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">Default</SelectItem>
                        <SelectItem value="top-left">Top Left</SelectItem>
                        <SelectItem value="top-center">Top Center</SelectItem>
                        <SelectItem value="top-right">Top Right</SelectItem>
                        <SelectItem value="center-left">Center Left</SelectItem>
                        <SelectItem value="center-right">Center Right</SelectItem>
                        <SelectItem value="bottom-left">Bottom Left</SelectItem>
                        <SelectItem value="bottom-center">Bottom Center</SelectItem>
                        <SelectItem value="bottom-right">Bottom Right</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <Separator />

            {/* Styles */}
            <div className="space-y-3">
                <Label className="text-xs font-medium">Styles</Label>

                {/* Fill Color */}

                <div className="space-y-2">
                    <Label htmlFor="style-fill" className="text-xs text-muted-foreground">
                        Fill Color
                    </Label>
                    <div className="flex items-center gap-2">
                        <ColorPicker
                            id="style-fill-colorpicker"
                            value={node.style?.fill || ''}
                            onChange={val => updateStyle('fill', val)}
                        />
                        <Input
                            id="style-fill"
                            value={node.style?.fill || ''}
                            onChange={(e) => updateStyle('fill', e.target.value)}
                            placeholder="#FFFFFF"
                            className="text-sm font-mono w-28"
                        />
                    </div>
                </div>

                {/* Stroke Color */}
                <div className="space-y-2">
                    <Label htmlFor="style-stroke" className="text-xs text-muted-foreground">
                        Stroke Color
                    </Label>
                    <div className="flex items-center gap-2">
                        <ColorPicker
                            id="style-stroke-colorpicker"
                            value={node.style?.stroke || ''}
                            onChange={val => updateStyle('stroke', val)}
                        />
                        <Input
                            id="style-stroke"
                            value={node.style?.stroke || ''}
                            onChange={(e) => updateStyle('stroke', e.target.value)}
                            placeholder="#000000"
                            className="text-sm font-mono w-28"
                        />
                    </div>
                </div>

                {/* Stroke Width */}
                <div className="space-y-2">
                    <Label htmlFor="style-stroke-width" className="text-xs text-muted-foreground">
                        Stroke Width
                    </Label>
                    <Input
                        id="style-stroke-width"
                        type="number"
                        value={node.style?.['stroke-width'] || ''}
                        onChange={(e) => updateStyle('stroke-width', e.target.value)}
                        placeholder="1"
                        className="text-sm"
                    />
                </div>
            </div>

            {/* Fields / Methods (for sql_table and class diagrams) */}
            {(node.shape === 'sql_table' || node.shape === 'class' || (node.fields && node.fields.length > 0)) && (
                <>
                    <Separator />
                    <div className="space-y-3">
                        <Label className="text-xs font-medium">Fields & Methods</Label>

                        {/* Existing Fields */}
                        <div className="space-y-2">
                            {node.fields?.map((field, index) => (
                                <div key={index} className="p-2 border border-border rounded-md space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium">{field.name}</span>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6"
                                            onClick={() => removeField(index)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                    <Input
                                        value={field.type || ''}
                                        onChange={(e) => updateField(index, { type: e.target.value })}
                                        placeholder="Field type"
                                        className="text-xs"
                                    />
                                    <Select
                                        value={field.constraint || 'none'}
                                        onValueChange={(value) => updateField(index, { constraint: value === 'none' ? undefined : value })}
                                    >
                                        <SelectTrigger className="text-xs">
                                            <SelectValue placeholder="Constraint" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {D2_CONSTRAINTS.map((constraint) => (
                                                <SelectItem key={constraint} value={constraint}>
                                                    {constraint}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            ))}
                        </div>

                        {/* Add New Field */}
                        <div className="space-y-2 p-2 border border-dashed border-border rounded-md">
                            <Label className="text-xs text-muted-foreground">Add Field</Label>
                            <Input
                                value={newFieldName}
                                onChange={(e) => setNewFieldName(e.target.value)}
                                placeholder="Field name"
                                className="text-xs"
                            />
                            <Input
                                value={newFieldType}
                                onChange={(e) => setNewFieldType(e.target.value)}
                                placeholder="Field type"
                                className="text-xs"
                            />
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={addField}
                                disabled={!newFieldName}
                                className="w-full text-xs"
                            >
                                <Plus className="h-3 w-3 mr-1" />
                                Add Field
                            </Button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
