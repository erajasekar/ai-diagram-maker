/**
 * Custom Streamdown component configurations for consistent markdown rendering
 * These components ensure proper styling with Tailwind classes and maintain
 * design system consistency across the application.
 */

import type { ComponentPropsWithoutRef } from 'react';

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
    <pre {...props} className="bg-muted/50 text-foreground text-sm font-mono whitespace-pre-wrap rounded-md p-3 border border-border">
      {children}
    </pre>
  ),
  code: ({ children, ...props }: ComponentPropsWithoutRef<'code'>) => (
    <code {...props} className="bg-muted/50 text-foreground text-sm font-mono px-1.5 py-0.5 rounded">
      {children}
    </code>
  ),
};

/**
 * Custom Streamdown components for code blocks
 * Used in code editor for D2 streaming content
 */
export const codeBlockComponents = {
  pre: ({ children, ...props }: ComponentPropsWithoutRef<'pre'>) => (
    <pre {...props} className="bg-muted/50 text-foreground text-sm font-mono whitespace-pre-wrap rounded-md p-3 border border-border">
      {children}
    </pre>
  ),
  code: ({ children, ...props }: ComponentPropsWithoutRef<'code'>) => (
    <code {...props} className="bg-muted/50 text-foreground text-sm font-mono px-1.5 py-0.5 rounded">
      {children}
    </code>
  ),
};

