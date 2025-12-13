"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';

interface LayeredNodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function LayeredNodeEditor({ element, onChange }: LayeredNodeEditorProps) {
    const node = element.data as D2Node;
    if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line no-console
        console.debug('LAYER_EDITOR_DEBUG: rendering LayerNodeEditor with node:', node);
        // eslint-disable-next-line no-console
        console.debug('LAYER_EDITOR_DEBUG: nestedChildren count:', node.nestedChildren?.length || 0, 'children:', node.nestedChildren);
    }

    // Apply defaults if not set
    const outerStyle = node.style || {};
    const defaultOuterStyle = {
        fill: outerStyle.fill || '#FFFFFF',
        stroke: outerStyle.stroke || '#000000',
        'stroke-width': (outerStyle['stroke-width'] ?? 1)
    };

    // Get nested children (if any)
    const children = node.nestedChildren || [];

    const getChildDefaultStyle = (childIndex: number) => {
        const child = children[childIndex] || ({} as any);
        const innerStyle = child.style || {};
        return {
            fill: innerStyle.fill || '#FFFFFF',
            stroke: innerStyle.stroke || '#000000',
            'stroke-width': (innerStyle['stroke-width'] ?? 1)
        };
    };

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
        const target = { ...(updatedChildren[childIndex] || {} as any) };
        target.style = { ...(target.style || {}), [key]: value };
        updatedChildren[childIndex] = target as any;

        updateNode({ nestedChildren: updatedChildren });
    };

    // Extract markdown content from nested child (support multiple children).
    // Prefer `markdownContent` (set by parser), fall back to label containing `|md`.
    const getChildMarkdown = (childIndex: number) => {
        const child = children[childIndex] || ({} as any);
        if (child.markdownContent && String(child.markdownContent).trim()) return String(child.markdownContent).trim();
        const childLabel = (child.label as string) || '';
        const markdownMatch = childLabel.match(/\|md\s*([\s\S]*?)\s*\|$/);
        return markdownMatch ? markdownMatch[1].trim() : '';
    };

    const hasAnyChildMarkdown = children.some((_, i) => !!getChildMarkdown(i));

    const updateChildMarkdown = (childIndex: number, content: string) => {
        const updatedChildren = [...children];
        const existing = { ...(updatedChildren[childIndex] || {} as any) };
        // Store markdown in `markdownContent` for generator compatibility
        existing.markdownContent = content;
        // Keep label present for backward compatibility (optional)
        if (!existing.label || !String(existing.label).includes('|md')) {
            existing.label = `|md\n    ${content}\n  |`;
        } else {
            existing.label = `|md\n    ${content}\n  |`;
        }
        updatedChildren[childIndex] = existing as any;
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

            {hasAnyChildMarkdown && (
                <div className="space-y-2">
                    <label className="text-xs font-medium block">Child Markdown Content</label>
                    {children.map((c, idx) => {
                        const md = getChildMarkdown(idx);
                        return md ? (
                            <div key={`md-${idx}`} className="space-y-2">
                                <label htmlFor={`markdown-content-${idx}`} className="text-xs font-medium block">
                                    Child {idx + 1} Markdown
                                </label>
                                <Textarea
                                    id={`markdown-content-${idx}`}
                                    value={md}
                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => updateChildMarkdown(idx, e.target.value)}
                                    placeholder="Enter markdown content..."
                                    rows={4}
                                    className="text-sm font-mono"
                                />
                            </div>
                        ) : null;
                    })}
                </div>
            )}

            <div className="space-y-2">
                <label htmlFor="node-shape" className="text-xs font-medium block">
                    Shape
                </label>
                <Select
                    value={node.shape || 'rectangle'}
                    onValueChange={(value: string) => updateNode({ shape: value })}
                >
                    <SelectTrigger id="node-shape" className="text-sm">
                        <SelectValue placeholder="Select shape" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                        {D2_SHAPES.map((shape: string) => (
                            <SelectItem key={shape} value={shape} className="flex items-center gap-2">
                                <img
                                    src={`/shapes/${shape}.svg`}
                                    alt={shape}
                                    style={{ width: 24, height: 24, objectFit: 'contain', background: '#fff', borderRadius: 4, border: '1px solid #eee' }}
                                    onError={(e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none'; }}
                                />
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
                    <ColorPickerField
                        id="outer-fill"
                        label="Outer Fill Color"
                        value={defaultOuterStyle.fill}
                        onChange={(value) => updateOuterStyle('fill', value)}
                        placeholder="#FFFFFF"
                    />

                    <ColorPickerField
                        id="outer-stroke"
                        label="Outer Stroke Color"
                        value={defaultOuterStyle.stroke}
                        onChange={(value) => updateOuterStyle('stroke', value)}
                        placeholder="#000000"
                    />

                    <SimpleInputField
                        id="outer-stroke-width"
                        label="Outer Stroke Width"
                        type="number"
                        value={String(defaultOuterStyle['stroke-width'])}
                        onChange={(value) => updateOuterStyle('stroke-width', value)}
                        placeholder="1"
                        disabled={false}
                    />
                </StyleSection>
            </div>

            {children.length > 0 && (
                <>
                    <Separator />
                    <div className="space-y-3">
                        <h3 className="text-xs font-semibold text-muted-foreground">Inner Styles (Nested Children)</h3>
                        {children.map((child, idx) => {
                            const defaults = getChildDefaultStyle(idx);
                            const childId = child.id || `${node.id}.child.${idx}`;
                            return (
                                <div key={`child-${idx}`} className="space-y-3 border rounded p-2">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-medium">Child {idx + 1} — {childId}</h4>
                                    </div>
                                    <StyleSection>
                                        <div className="space-y-2">
                                            <label htmlFor={`child-${idx}-shape`} className="text-xs font-medium block">
                                                Inner Shape
                                            </label>
                                            <Select
                                                value={(child.shape as string) || 'rectangle'}
                                                onValueChange={(value: string) => {
                                                    const updated = [...children];
                                                    updated[idx] = { ...updated[idx], shape: value } as any;
                                                    updateNode({ nestedChildren: updated });
                                                }}
                                            >
                                                <SelectTrigger id={`child-${idx}-shape`} className="text-sm">
                                                    <SelectValue placeholder="Select shape" />
                                                </SelectTrigger>
                                                <SelectContent className="max-h-[300px]">
                                                    {D2_SHAPES.map((shape: string) => (
                                                        <SelectItem key={shape} value={shape} className="flex items-center gap-2">
                                                            <img
                                                                src={`/shapes/${shape}.svg`}
                                                                alt={shape}
                                                                style={{ width: 24, height: 24, objectFit: 'contain', background: '#fff', borderRadius: 4, border: '1px solid #eee' }}
                                                                onError={(e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = 'none'; }}
                                                            />
                                                            <span>{shape}</span>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <ColorPickerField
                                            id={`inner-fill-${idx}`}
                                            label={`Inner Fill Color ${idx + 1}`}
                                            value={defaults.fill}
                                            onChange={(value) => updateInnerStyle(idx, 'fill', value)}
                                            placeholder="#FFFFFF"
                                        />

                                        <ColorPickerField
                                            id={`inner-stroke-${idx}`}
                                            label={`Inner Stroke Color ${idx + 1}`}
                                            value={defaults.stroke}
                                            onChange={(value) => updateInnerStyle(idx, 'stroke', value)}
                                            placeholder="#000000"
                                        />

                                        <SimpleInputField
                                            id={`inner-stroke-width-${idx}`}
                                            label="Inner Stroke Width"
                                            type="number"
                                            value={String(defaults['stroke-width'])}
                                            onChange={(value) => updateInnerStyle(idx, 'stroke-width', value)}
                                            placeholder="1"
                                            disabled={false}
                                        />
                                    </StyleSection>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
