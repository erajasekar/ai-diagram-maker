/**
 * Markdown Editor - Edit D2 markdown blocks
 */

"use client";

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2MarkdownBlock } from '@/lib/d2-parser/types';
import { FormField, SelectField, StyleSection, SimpleInputField } from './components/FormFields';
import { POSITION_OPTIONS } from './constants';

interface MarkdownEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
}

export function MarkdownEditor({ element, onChange, isStructuredDiagram = false }: MarkdownEditorProps) {
    const markdown = element.data as D2MarkdownBlock;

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

    return (
        <div className="space-y-4">
            <FormField
                id="markdown-id"
                label="Block ID"
                value={markdown.id}
                onChange={(value) => updateMarkdown({ id: value })}
                className="text-sm font-mono"
                disabled={isStructuredDiagram}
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
                    disabled={isStructuredDiagram}
                />
                <p className="text-xs text-muted-foreground">
                    Supports standard markdown: # headings, **bold**, *italic*, etc.
                </p>
            </div>

            <SelectField
                id="markdown-near"
                label="Position (near)"
                value={markdown.near || 'none'}
                onChange={(value) => updateMarkdown({ near: value === 'none' ? undefined : value })}
                options={POSITION_OPTIONS}
                placeholder="Select position"
                disabled={isStructuredDiagram}
            />

            <Separator />

            <StyleSection>
                <SimpleInputField
                    id="markdown-fill"
                    label="Background Color"
                    value={markdown.style?.fill || ''}
                    onChange={(value) => updateStyle('fill', value)}
                    placeholder="#FFFFFF"
                />

                <SimpleInputField
                    id="markdown-stroke"
                    label="Border Color"
                    value={markdown.style?.stroke || ''}
                    onChange={(value) => updateStyle('stroke', value)}
                    placeholder="#000000"
                />

                <SimpleInputField
                    id="markdown-font-size"
                    label="Font Size"
                    type="number"
                    value={String(markdown.style?.['font-size'] || '')}
                    onChange={(value) => updateStyle('font-size', value)}
                    placeholder="14"
                    disabled={isStructuredDiagram}
                />

                <SimpleInputField
                    id="markdown-font-color"
                    label="Text Color"
                    value={markdown.style?.['font-color'] || ''}
                    onChange={(value) => updateStyle('font-color', value)}
                    placeholder="#000000"
                />
            </StyleSection>

            <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-xs text-muted-foreground">
                    <strong>Preview:</strong>
                </p>
                <div className="mt-2 text-xs whitespace-pre-wrap">
                    {markdown.content.split('\n').slice(0, 3).join('\n')}
                    {markdown.content.split('\n').length > 3 && '\n...'}
                </div>
            </div>
        </div>
    );
}
