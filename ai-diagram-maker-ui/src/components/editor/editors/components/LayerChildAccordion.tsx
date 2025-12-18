"use client";

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { D2_SHAPES } from '@/lib/d2-parser/constants';
import type { D2Node } from '@/lib/d2-parser/types';
import { ColorPickerField, StyleSection, SimpleInputField } from './FormFields';

interface LayerChildAccordionProps {
  items: D2Node[];
  parentNodeId: string;
  onUpdate: (childIndex: number, updates: Partial<D2Node>) => void;
  onStyleUpdate: (childIndex: number, key: string, value: string | number) => void;
  onMarkdownUpdate: (childIndex: number, content: string) => void;
}

/**
 * Extracts markdown content from a child node
 */
function getChildMarkdown(child: D2Node): string {
  if (child.markdownContent && String(child.markdownContent).trim()) {
    return String(child.markdownContent).trim();
  }

  const childLabel = (child.label as string) || '';
  const markdownMatch = childLabel.match(/\|md\s*([\s\S]*?)\s*\|$/);
  return markdownMatch ? markdownMatch[1].trim() : '';
}

export function LayerChildAccordion({
  items,
  parentNodeId,
  onUpdate,
  onStyleUpdate,
  onMarkdownUpdate
}: LayerChildAccordionProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1">
      <label className="text-[13px] font-medium block">Nested Elements ({items.length})</label>
      {items.map((child, idx) => {
        const isExpanded = expandedIndex === idx;
        const childId = child.id || `${parentNodeId}.child.${idx}`;
        const childStyle = child.style || {};
        const defaultStyle = {
          fill: childStyle.fill || '#FFFFFF',
          stroke: childStyle.stroke || '#000000',
          'stroke-width': (childStyle['stroke-width'] ?? 1)
        };
        const markdownContent = getChildMarkdown(child);

        return (
          <div key={`child-${idx}`} className="border rounded overflow-hidden">
            {/* Accordion Header */}
            <button
              type="button"
              onClick={() => setExpandedIndex(isExpanded ? null : idx)}
              className="w-full flex items-center justify-between p-2 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
            >
              <div className="flex items-center gap-2">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="text-[13px] font-medium">
                Element {idx + 1} — {childId}
                </span>
              </div>
            </button>

            {/* Accordion Content */}
            {isExpanded && (
              <div className="p-3 space-y-3 bg-background">
                <SimpleInputField
                  id={`child-${idx}-label`}
                  label={`Label ${idx + 1}`}
                  type="text"
                  value={child.label || childId}
                  onChange={(value) => onUpdate(idx, { label: value, labelExplicit: true })}
                  placeholder={childId}
                  disabled={false}
                />

                {/* Markdown Content */}
                {markdownContent && (
                  <div className="space-y-2">
                    <label htmlFor={`markdown-content-${idx}`} className="text-xs font-medium block">
                      Markdown Content
                    </label>
                    <Textarea
                      id={`markdown-content-${idx}`}
                      value={markdownContent}
                      onChange={(e) => onMarkdownUpdate(idx, e.target.value)}
                      placeholder="Enter markdown content..."
                      rows={4}
                      className="text-sm font-mono"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor={`child-${idx}-shape`} className="text-xs font-medium block">
                    Shape {idx + 1}
                  </label>
                  <Select
                    value={(child.shape as string) || 'rectangle'}
                    onValueChange={(value: string) => onUpdate(idx, { shape: value })}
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
                            onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                          <span>{shape}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <StyleSection>
                  <ColorPickerField
                    id={`child-${idx}-fill`}
                    label={`Fill Color ${idx + 1}`}
                    value={defaultStyle.fill}
                    onChange={(value) => onStyleUpdate(idx, 'fill', value)}
                    placeholder="#FFFFFF"
                  />

                  <ColorPickerField
                    id={`child-${idx}-stroke`}
                    label={`Stroke Color ${idx + 1}`}
                    value={defaultStyle.stroke}
                    onChange={(value) => onStyleUpdate(idx, 'stroke', value)}
                    placeholder="#000000"
                  />

                  <SimpleInputField
                    id={`child-${idx}-stroke-width`}
                    label={`Stroke Width ${idx + 1}`}
                    type="number"
                    value={String(defaultStyle['stroke-width'])}
                    onChange={(value) => onStyleUpdate(idx, 'stroke-width', value)}
                    placeholder="1"
                    disabled={false}
                  />
                </StyleSection>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
