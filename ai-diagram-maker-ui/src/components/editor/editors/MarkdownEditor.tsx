/**
 * Markdown Editor - Edit D2 markdown blocks
 */

"use client";

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { D2Element, D2MarkdownBlock } from '@/lib/d2-parser/types';

interface MarkdownEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
}

export function MarkdownEditor({ element, onChange }: MarkdownEditorProps) {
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
            {/* Block ID */}
            <div className="space-y-2">
                <Label htmlFor="markdown-id" className="text-xs font-medium">
                    Block ID
                </Label>
                <Input
                    id="markdown-id"
                    value={markdown.id}
                    onChange={(e) => updateMarkdown({ id: e.target.value })}
                    className="text-sm font-mono"
                />
            </div>

            {/* Markdown Content */}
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
                />
                <p className="text-xs text-muted-foreground">
                    Supports standard markdown: # headings, **bold**, *italic*, etc.
                </p>
            </div>

            {/* Position (near) */}
            <div className="space-y-2">
                <Label htmlFor="markdown-near" className="text-xs font-medium">
                    Position (near)
                </Label>
                <Select
                    value={markdown.near || 'none'}
                    onValueChange={(value) => updateMarkdown({ near: value === 'none' ? undefined : value })}
                >
                    <SelectTrigger id="markdown-near" className="text-sm">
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
                    <Label htmlFor="markdown-fill" className="text-xs text-muted-foreground">
                        Background Color
                    </Label>
                    <Input
                        id="markdown-fill"
                        value={markdown.style?.fill || ''}
                        onChange={(e) => updateStyle('fill', e.target.value)}
                        placeholder="#FFFFFF"
                        className="text-sm font-mono"
                    />
                </div>

                {/* Stroke Color */}
                <div className="space-y-2">
                    <Label htmlFor="markdown-stroke" className="text-xs text-muted-foreground">
                        Border Color
                    </Label>
                    <Input
                        id="markdown-stroke"
                        value={markdown.style?.stroke || ''}
                        onChange={(e) => updateStyle('stroke', e.target.value)}
                        placeholder="#000000"
                        className="text-sm font-mono"
                    />
                </div>

                {/* Font Size */}
                <div className="space-y-2">
                    <Label htmlFor="markdown-font-size" className="text-xs text-muted-foreground">
                        Font Size
                    </Label>
                    <Input
                        id="markdown-font-size"
                        type="number"
                        value={markdown.style?.['font-size'] || ''}
                        onChange={(e) => updateStyle('font-size', e.target.value)}
                        placeholder="14"
                        className="text-sm"
                    />
                </div>

                {/* Font Color */}
                <div className="space-y-2">
                    <Label htmlFor="markdown-font-color" className="text-xs text-muted-foreground">
                        Text Color
                    </Label>
                    <Input
                        id="markdown-font-color"
                        value={markdown.style?.['font-color'] || ''}
                        onChange={(e) => updateStyle('font-color', e.target.value)}
                        placeholder="#000000"
                        className="text-sm font-mono"
                    />
                </div>
            </div>

            {/* Preview Info */}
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
