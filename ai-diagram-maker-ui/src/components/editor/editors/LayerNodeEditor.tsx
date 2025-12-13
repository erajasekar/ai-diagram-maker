"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import { FormField, ColorPickerField, StyleSection, SimpleInputField } from './components/FormFields';

interface LayerNodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function LayerNodeEditor({ element, onChange }: LayerNodeEditorProps) {
    const node = element.data as D2Node;
    if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line no-console
        console.debug('LAYER_EDITOR_DEBUG: rendering LayerNodeEditor with node:', node);
    }

    // Default values
    const outerStyle = node.style || {};
    const innerStyle = node.innerStyle || {};
    const outerFill = outerStyle.fill || '#FFFFFF';
    const outerStroke = outerStyle.stroke || '#000000';
    const outerStrokeWidth = outerStyle['stroke-width'] ?? 1;
    const innerFill = innerStyle.fill || '#FFFFFF';
    const innerStroke = innerStyle.stroke || '#000000';
    const innerStrokeWidth = innerStyle['stroke-width'] ?? 1;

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

    const updateInnerStyle = (key: string, value: string | number) => {
        updateNode({
            innerStyle: {
                ...node.innerStyle,
                [key]: value
            }
        });
    };

    return (
        <div className="space-y-4">
            <FormField
                id="node-id"
                label="Block ID"
                value={node.id}
                onChange={(value) => updateNode({ id: value })}
                disabled={true}
            />

            {/* Markdown Content */}
            <div className="space-y-2">
                <label htmlFor="markdown-content" className="text-xs font-medium block">
                    Markdown Content
                </label>
                <Textarea
                    id="markdown-content"
                    value={node.markdownContent || ''}
                    onChange={(e) => updateNode({ markdownContent: e.target.value })}
                    placeholder="Enter markdown content..."
                    className="min-h-[100px] font-mono text-sm"
                />
            </div>

            <Separator />

            {/* Outer Properties */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground/80">Outer Container</h3>

                {node.shape && (
                    <div className="space-y-2">
                        <label htmlFor="outer-shape" className="text-xs font-medium block">
                            Outer Shape
                        </label>
                        <Select
                            value={node.shape || 'rectangle'}
                            onValueChange={(value) => updateNode({ shape: value })}
                        >
                            <SelectTrigger id="outer-shape" className="text-sm">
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

                <StyleSection>
                    <ColorPickerField
                        id="outer-fill"
                        label="Outer Fill Color"
                        value={String(outerFill)}
                        onChange={(value) => updateOuterStyle('fill', value)}
                        placeholder="#FFFFFF"
                    />

                    <ColorPickerField
                        id="outer-stroke"
                        label="Outer Stroke Color"
                        value={String(outerStroke)}
                        onChange={(value) => updateOuterStyle('stroke', value)}
                        placeholder="#000000"
                    />

                    <SimpleInputField
                        id="outer-stroke-width"
                        label="Outer Stroke Width"
                        type="number"
                        value={String(outerStrokeWidth)}
                        onChange={(value) => updateOuterStyle('stroke-width', value)}
                        placeholder="1"
                    />
                </StyleSection>
            </div>

            <Separator />

            {/* Inner Properties */}
            <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground/80">Inner Container</h3>

                <div className="space-y-2">
                    <label htmlFor="inner-shape" className="text-xs font-medium block">
                        Inner Shape
                    </label>
                    <Select
                        value={node.innerShape || 'rectangle'}
                        onValueChange={(value) => updateNode({ innerShape: value })}
                    >
                        <SelectTrigger id="inner-shape" className="text-sm">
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

                <StyleSection>
                    <ColorPickerField
                        id="inner-fill"
                        label="Inner Fill Color"
                        value={String(innerFill)}
                        onChange={(value) => updateInnerStyle('fill', value)}
                        placeholder="#FFFFFF"
                    />

                    <ColorPickerField
                        id="inner-stroke"
                        label="Inner Stroke Color"
                        value={String(innerStroke)}
                        onChange={(value) => updateInnerStyle('stroke', value)}
                        placeholder="#000000"
                    />

                    <SimpleInputField
                        id="inner-stroke-width"
                        label="Inner Stroke Width"
                        type="number"
                        value={String(innerStrokeWidth)}
                        onChange={(value) => updateInnerStyle('stroke-width', value)}
                        placeholder="1"
                    />
                </StyleSection>
            </div>
        </div>
    );
}
