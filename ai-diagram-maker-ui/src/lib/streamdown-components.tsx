/**
 * Custom Streamdown component configurations for consistent markdown rendering
 * These components ensure proper styling with Tailwind classes and maintain
 * design system consistency across the application.
 */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DARK_THEME_COLORS, EDITOR_OPTIONS, LIGHT_THEME_COLORS } from '@/lib/constants/editor-theme';
import { toMermaidLiveEditUrl } from '@/lib/mermaid-live-url';

import type { ComponentPropsWithoutRef } from 'react';

function hasMermaidLanguageClass(className: string | undefined): boolean {
  if (!className) return false;
  return /\blanguage-mermaid\b/.test(className) || /\blang-mermaid\b/.test(className);
}

function isMermaidCodeBlock(
  children: ComponentPropsWithoutRef<'pre'>['children'],
  preClassName?: string,
): boolean {
  if (hasMermaidLanguageClass(preClassName)) return true;
  if (!children) return false;

  // Streamdown renders fenced blocks as: <pre><code class="language-xxx">...</code></pre>
  // But because we override the `code` component, the child type may be our custom
  // component instead of the literal string "code". So we must detect mermaid by className,
  // not by element type.
  const childArray = Array.isArray(children) ? children : [children];
  for (const child of childArray) {
    if (!child || typeof child !== 'object') continue;
    // ReactElement without importing React types: check for props
    const anyChild = child as { props?: { className?: string } };
    if (hasMermaidLanguageClass(anyChild.props?.className)) return true;
  }

  return false;
}

function CodeBlockPre({ children, ...props }: ComponentPropsWithoutRef<'pre'>) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [showMermaidLinkAfterStable, setShowMermaidLinkAfterStable] = useState(false);
  const showMermaidLiveLink = useMemo(
    () => isMermaidCodeBlock(children, props.className),
    [children, props.className],
  );
  const showActionButtons = !showMermaidLiveLink || showMermaidLinkAfterStable;

  // Streamdown can render incomplete markdown while the assistant is still streaming.
  // Delay the Mermaid Live link until the code block stops changing.
  useEffect(() => {
    if (!showMermaidLiveLink) {
      setShowMermaidLinkAfterStable(false);
      return;
    }

    setShowMermaidLinkAfterStable(false);
    const timeoutId = window.setTimeout(() => {
      setShowMermaidLinkAfterStable(true);
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [children, showMermaidLiveLink]);

  useEffect(() => {
    const root = window.document.documentElement;
    const getThemeFromRoot = (): 'light' | 'dark' => (root.classList.contains('dark') ? 'dark' : 'light');

    setResolvedTheme(getThemeFromRoot());

    const observer = new MutationObserver(() => {
      setResolvedTheme(getThemeFromRoot());
    });
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const colors = resolvedTheme === 'light' ? LIGHT_THEME_COLORS : DARK_THEME_COLORS;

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

  const handleOpenInMermaidLive = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const code = preRef.current?.innerText ?? '';
    if (!code.trim()) return;

    const url = toMermaidLiveEditUrl(code.trim(), 'default');
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  return (
    <div className="relative group">
      <pre
        ref={preRef}
        {...props}
        className="whitespace-pre-wrap rounded-md p-3 pb-8 border"
        style={{
          backgroundColor: colors.background,
          color: colors.foreground,
          borderColor: colors.border,
          fontFamily: EDITOR_OPTIONS.fontFamily,
          fontSize: EDITOR_OPTIONS.fontSize,
          lineHeight: EDITOR_OPTIONS.lineHeight,
        }}
      >
        {children}
      </pre>
      {showActionButtons && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          {showMermaidLiveLink && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  onClick={handleOpenInMermaidLive}
                  aria-label="Open in Mermaid Live"
                >
                  <ExternalLink />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-medium">Open in Mermaid Live</p>
              </TooltipContent>
            </Tooltip>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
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
            </TooltipTrigger>
            <TooltipContent>
              <p className="font-medium">{copied ? 'Copied' : 'Copy code'}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      )}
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
    <code
      {...props}
      className={[props.className, 'text-sm font-mono'].filter(Boolean).join(' ')}
      style={{
        color: 'inherit',
        backgroundColor: 'transparent',
      }}
    >
      {children}
    </code>
  ),
};

