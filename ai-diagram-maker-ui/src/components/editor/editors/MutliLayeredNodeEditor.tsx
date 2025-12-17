"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Node } from '@/lib/d2-parser/types';
import type { LayeredNodeEditorProps } from '../types/editor-types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';
import { NestedChildEditor } from './components/NestedChildEditor';
import { ChildrenMarkdownEditor } from './components/ChildrenMarkdownEditor';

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
    const isER = node.shape === 'sql_table';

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

    const updateInnerStyle = (childIndex: number, key: string, value: string | number) => {
        if (!children || children.length === 0) return;

        const updatedChildren = [...children];
        const target = { ...(updatedChildren[childIndex] || {} as D2Node) };
        target.style = { ...(target.style || {}), [key]: value };
        updatedChildren[childIndex] = target;

        updateNode({ nestedChildren: updatedChildren });
    };

    const updateChild = (childIndex: number, updates: Partial<D2Node>) => {
        const updatedChildren = [...children];
        updatedChildren[childIndex] = { ...updatedChildren[childIndex], ...updates };
        updateNode({ nestedChildren: updatedChildren });
    };

    const updateChildMarkdown = (childIndex: number, content: string) => {
        const updatedChildren = [...children];
        const existing = { ...(updatedChildren[childIndex] || {} as D2Node) };
        // Store markdown in `markdownContent` for generator compatibility
        existing.markdownContent = content;
        // Keep label present for backward compatibility (optional)
        existing.label = `|md\n    ${content}\n  |`;
        updatedChildren[childIndex] = existing;
        updateNode({ nestedChildren: updatedChildren });
    };

    return (
        <div className="space-y-4">
            <FormField
                id="node-id"
                label="Block ID"
                value={node.id}
                onChange={() => { }}
                disabled={true}
            />

            <SimpleInputField
                id="node-label"
                label="Label"
                type="text"
                value={node.label || node.id}
                onChange={(value) => updateNode({ label: value, labelExplicit: true })}
                placeholder={node.id}
                disabled={false}
            />

            {children.length > 0 && (
                <div className="py-2">
                    <label className="text-xs font-medium">Inner Children ({children.length})</label>
                    <ul className="text-sm font-mono text-muted-foreground mt-1 space-y-1">
                        {children.map((c, i) => (
                            <li key={`summary-${i}`}>{i + 1}. {c.id || `${node.id}.child.${i}`}</li>
                        ))}
                    </ul>
                </div>
            )}

            <ChildrenMarkdownEditor
                childNodes={children}
                onMarkdownUpdate={updateChildMarkdown}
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
                <h3 className="text-xs font-semibold text-muted-foreground">Outer Styles (Parent Container)</h3>
                <StyleSection>
                    <ColorPickerField id="outer-fill" label="Heading Color" value={defaultOuterStyle.fill} onChange={(value) => updateOuterStyle('fill', value)} placeholder="#FFFFFF" />

                    <ColorPickerField id="outer-stroke" label="Row Color" value={defaultOuterStyle.stroke} onChange={(value) => updateOuterStyle('stroke', value)} placeholder={node.shape === 'sql_table' ? '#FFFFFF' : '#000000'} />

                    <SimpleInputField id="outer-stroke-width" label="Outer Stroke Width" type="number" value={String(defaultOuterStyle['stroke-width'])} onChange={(value) => updateOuterStyle('stroke-width', value)} placeholder="1" disabled={false} />
                </StyleSection>
            </div>

            {children.length > 0 && (
                <>
                    <Separator />
                    <div className="space-y-3">
                        <h3 className="text-xs font-semibold text-muted-foreground">Inner Styles (Nested Children)</h3>
                        {children.map((child, idx) => (
                            <NestedChildEditor
                                key={`child-${idx}`}
                                child={child}
                                childIndex={idx}
                                parentNodeId={node.id}
                                isER={isER}
                                onUpdate={updateChild}
                                onStyleUpdate={updateInnerStyle}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
