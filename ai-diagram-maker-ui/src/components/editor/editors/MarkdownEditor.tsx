"use client";

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2MarkdownBlock } from '@/lib/d2-parser/types';
import { FormField, StyleSection, SimpleInputField, ColorPickerField } from './components/FormFields';

interface MarkdownEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}
export function MarkdownEditor({ element, onChange, isStructuredDiagram = false, diagramType }: MarkdownEditorProps) {
    const markdown = element.data as D2MarkdownBlock;
    const isLayerDiagram = diagramType === 'layer';

    const updateMarkdown = (updates: Partial<D2MarkdownBlock>) => {
        onChange({
            ...element,
            data: {
                ...markdown,
                ...updates
            }
        });
    };

    const updateStyle = (key: string, value: string) => {
        updateMarkdown({
            style: {
                ...markdown.style,
                [key]: value
            }
        });
    };

    // For layer diagrams, use "Fill Color" instead of "Background Color"
    const fillColorLabel = isLayerDiagram ? "Fill Color" : "Background Color";
    const strokeColorLabel = isLayerDiagram ? "Stroke Color" : "Border Color";

    return (
        <div className="space-y-4">
            <FormField
                id="markdown-id"
                label="Block ID"
                value={markdown.id}
                onChange={(value) => updateMarkdown({ id: value })}
                className="text-sm font-mono"
                disabled={true}
            />

            <div className="space-y-2">
                <Label htmlFor="markdown-content" className="text-xs font-medium">
                    Markdown Content
                </Label>
                <Textarea
                    id="markdown-content"
                    value={markdown.content}
                    onChange={(e) => updateMarkdown({ content: e.target.value })}
                    placeholder="Enter markdown content..."
                    className="text-sm font-mono min-h-[200px]"
                    // Allow editing markdown for ER diagrams (title blocks) even if diagram is structured
                    disabled={isStructuredDiagram && !(diagramType === 'erd' || diagramType === 'class')}
                />
                <p className="text-xs text-muted-foreground">
                    Supports standard markdown: # headings, **bold**, *italic*, etc.
                </p>
            </div>

            <Separator />

            <StyleSection>
                <ColorPickerField
                    id="markdown-fill"
                    label={fillColorLabel}
                    value={markdown.style?.fill || '#FFFFFF'}
                    onChange={(value) => updateStyle('fill', value)}
                    placeholder="#FFFFFF"
                />

                <ColorPickerField
                    id="markdown-stroke"
                    label={strokeColorLabel}
                    value={markdown.style?.stroke || '#000000'}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder="#000000"
                />

                {(!markdown.content || markdown.content.trim() === '') && (
                    <>
                        <SimpleInputField
                            id="markdown-font-size"
                            label="Font Size"
                            type="number"
                            value={String(markdown.style?.['font-size'] || '14')}
                            onChange={(value) => updateStyle('font-size', value)}
                            placeholder="14"
                            disabled={isStructuredDiagram}
                        />

                        <SimpleInputField
                            id="markdown-font-color"
                            label="Text Color"
                            value={markdown.style?.['font-color'] || '#000000'}
                            onChange={(value) => updateStyle('font-color', value)}
                            placeholder="#000000"
                        />
                    </>
                )}
            </StyleSection>

            {/* Preview removed per UX request */}
        </div>
    );
}
