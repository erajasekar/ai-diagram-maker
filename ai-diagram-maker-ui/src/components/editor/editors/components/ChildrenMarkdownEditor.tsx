/**
 * Reusable component for editing markdown content in nested children
 * Extracted from LayeredNodeEditor for better maintainability
 */
"use client";

import { Textarea } from '@/components/ui/textarea';
import type { D2Node } from '@/lib/d2-parser/types';
import type { ChildrenMarkdownEditorProps } from '../../types/editor-types';
import { MD_BLOCK_REGEX } from '@/lib/d2-parser/parser/regex-constants';

/**
 * Extracts markdown content from a child node
 */
function getChildMarkdown(child: D2Node): string {
  if (child.markdownContent && String(child.markdownContent).trim()) {
    return String(child.markdownContent).trim();
  }

  const childLabel = (child.label as string) || '';
  const markdownMatch = childLabel.match(MD_BLOCK_REGEX);
  return markdownMatch ? markdownMatch[1].trim() : '';
}

/**
 * Component for editing markdown in nested children
 */
export function ChildrenMarkdownEditor({ childNodes, onMarkdownUpdate }: ChildrenMarkdownEditorProps) {
  const hasAnyChildMarkdown = childNodes.some((child) => !!getChildMarkdown(child));

  if (!hasAnyChildMarkdown) {
    return null;
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium block">Child Markdown Content</label>
      {childNodes.map((child, idx) => {
        const markdownContent = getChildMarkdown(child);

        if (!markdownContent) {
          return null;
        }

        return (
          <div key={`md-${idx}`} className="space-y-2">
            <label htmlFor={`markdown-content-${idx}`} className="text-xs font-medium block">
              Child {idx + 1} Markdown
            </label>
            <Textarea
              id={`markdown-content-${idx}`}
              value={markdownContent}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                onMarkdownUpdate(idx, e.target.value)
              }
              placeholder="Enter markdown content..."
              rows={4}
              className="text-sm font-mono"
            />
          </div>
        );
      })}
    </div>
  );
}
