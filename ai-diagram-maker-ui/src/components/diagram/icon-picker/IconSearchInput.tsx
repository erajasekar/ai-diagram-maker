/**
 * IconSearchInput component
 * Search input with clear button and debouncing
 */

import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import type { IconSearchInputProps } from '@/lib/types/icon-picker.types';

export function IconSearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search icons...',
}: IconSearchInputProps) {
  return (
    <div className="relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
        <Search className="w-4 h-4" />
      </div>

      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') onClear(); }}
        placeholder={placeholder}
        className={cn('pl-10 pr-10', 'focus:ring-2 focus:ring-ring')}
        aria-label="Search icons"
      />

      {value && (
        <button
          type="button"
          onClick={onClear}
          className={cn(
            'absolute right-3 top-1/2 -translate-y-1/2',
            'text-muted-foreground hover:text-foreground',
            'transition-colors duration-200',
            'focus:outline-none'
          )}
          aria-label="Clear search"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
