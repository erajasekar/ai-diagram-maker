"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Code, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/** D2 code block languages (label: |lang) */
export const CODE_BLOCK_LANGUAGES = [
  'python',
  'go',
  'javascript',
  'typescript',
  'java',
  'csharp',
  'rust',
  'sql',
  'bash',
  'json',
  'yaml',
  'md',
] as const;

export type CodeBlockLanguage = (typeof CODE_BLOCK_LANGUAGES)[number];

interface CodeBlockEditDialogProps {
  value: string;
  language: string;
  onChange: (content: string, language?: string) => void;
  /** Short label for the trigger chip (e.g. "Go", "Python") */
  previewLabel?: string;
}

/**
 * CodeBlockEditDialog – Dedicated editor for D2 code blocks (label: |go, |python, etc.).
 * Provides language selector and a large code area with Apply/Cancel.
 */
export function CodeBlockEditDialog({
  value,
  language,
  onChange,
  previewLabel,
}: CodeBlockEditDialogProps) {
  const [open, setOpen] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const [localLang, setLocalLang] = useState(language);

  useEffect(() => {
    if (open) {
      setLocalValue(value);
      setLocalLang(language);
    }
  }, [open, value, language]);

  const handleApply = useCallback(() => {
    const newLang =
      CODE_BLOCK_LANGUAGES.includes(localLang as CodeBlockLanguage) ? localLang : language;
    onChange(localValue, newLang !== language ? newLang : undefined);
    setOpen(false);
  }, [localValue, localLang, language, onChange]);

  const handleCancel = useCallback(() => {
    setLocalValue(value);
    setLocalLang(language);
    setOpen(false);
  }, [value, language]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleApply();
      }
    },
    [handleApply]
  );

  const displayLang = previewLabel ?? (language || 'code');
  const firstLine = value.split('\n')[0]?.trim() || '';
  const chipLabel =
    firstLine.length > 18 ? `${firstLine.slice(0, 18)}…` : firstLine || `${displayLang} code`;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 max-w-[220px] gap-2 text-sm font-normal"
        onClick={() => setOpen(true)}
        title={value ? `${displayLang} code block` : 'Empty code block'}
      >
        <Code className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate text-muted-foreground">{chipLabel}</span>
        <PenLine className="h-3 w-3 shrink-0 text-muted-foreground ml-auto" />
      </Button>

      <Dialog open={open} onOpenChange={(isOpen) => (!isOpen ? handleCancel() : setOpen(true))}>
        <DialogContent
          className="w-[90vw] max-w-[800px] p-0 gap-0 overflow-hidden flex flex-col max-h-[85vh]"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Code className="h-4 w-4 text-muted-foreground" />
              Edit Code Block
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col flex-1 min-h-0 px-6 py-3">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Language
              </span>
              <Select
                value={CODE_BLOCK_LANGUAGES.includes(localLang as CodeBlockLanguage) ? localLang : 'python'}
                onValueChange={setLocalLang}
              >
                <SelectTrigger className="w-[140px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[72]">
                  {CODE_BLOCK_LANGUAGES.map((lang) => (
                    <SelectItem key={lang} value={lang}>
                      {lang}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              value={localValue}
              onChange={(e) => setLocalValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter code..."
              className="flex-1 min-h-[280px] resize-none font-mono text-sm rounded border"
              autoFocus
              spellCheck={false}
            />
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20 shrink-0">
            <span className="text-xs text-muted-foreground mr-auto self-center">
              Press <kbd className="rounded border border-border px-1 py-0.5 text-xs font-mono bg-muted">⌘ Enter</kbd> to apply
            </span>
            <Button variant="outline" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleApply}>
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
