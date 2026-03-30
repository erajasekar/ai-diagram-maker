/**
 * Custom Streamdown component configurations for consistent markdown rendering
 * These components ensure proper styling with Tailwind classes and maintain
 * design system consistency across the application.
 */

"use client";

import { useCallback, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

import type { ComponentPropsWithoutRef } from 'react';

function CodeBlockPre({ children, ...props }: ComponentPropsWithoutRef<'pre'>) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = preRef.current?.innerText ?? '';
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // No toast here to keep this renderer lightweight.
      setCopied(false);
    }
  }, []);

  return (
    <div className="relative group">
      <pre
        ref={preRef}
        {...props}
        className="bg-muted/50 text-foreground text-sm font-mono whitespace-pre-wrap rounded-md p-3 border border-border"
      >
        {children}
      </pre>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void handleCopy();
          }}
          aria-label={copied ? 'Copied' : 'Copy code'}
        >
          <Copy className={copied ? 'text-green-600' : ''} />
        </Button>
      </div>
    </div>
  );
}

/**
 * Custom Streamdown components for chat messages
 * Provides styled HTML elements for markdown rendering
 */
export const chatMessageComponents = {
  ul: ({ children, ...props }: ComponentPropsWithoutRef<'ul'>) => (
    <ul {...props} className="list-disc list-outside ml-4 space-y-1 my-2">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: ComponentPropsWithoutRef<'ol'>) => (
    <ol {...props} className="list-decimal list-outside ml-4 space-y-1 my-2">
      {children}
    </ol>
  ),
  li: ({ children, ...props }: ComponentPropsWithoutRef<'li'>) => (
    <li {...props} className="py-0.5">
      {children}
    </li>
  ),
  p: ({ children, ...props }: ComponentPropsWithoutRef<'p'>) => (
    <p {...props} className="my-2">
      {children}
    </p>
  ),
  pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
    <CodeBlockPre {...props}>{children}</CodeBlockPre>
  ),
  code: ({ children, ...props }: ComponentPropsWithoutRef<'code'>) => (
    <code {...props} className="text-foreground text-sm font-mono">
      {children}
    </code>
  ),
};

