/**
 * Type definitions for properties panel popover components
 */

import type { ReactNode } from 'react';

export interface ColorSwatchButtonProps {
  color: string;
  isSelected: boolean;
  onSelect: () => void;
}

export interface ColorPaletteSectionProps {
  label: string;
  colors: readonly string[];
  value: string;
  onSelect: (color: string) => void;
  /** Number of columns in the swatch grid. Defaults to 8. */
  cols?: number;
}

export interface IconPopoverShellProps {
  /** Icon or content for the trigger button */
  icon: ReactNode;
  /** Accessible label for the trigger */
  ariaLabel: string;
  /** Class for the popover content (width, padding) */
  contentClassName: string;
  /** Optional extra class for the trigger button (e.g. "relative" for color dot) */
  triggerClassName?: string;
  /** Optional content rendered inside the trigger (e.g. color preview dot) */
  triggerExtra?: ReactNode;
  /** Trigger button variant: 'outline' = bordered, 'ghost' = flat (no border). Default 'outline'. */
  triggerVariant?: 'outline' | 'ghost';
  /** Optional override for popover side */
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Optional override for popover align */
  align?: 'start' | 'center' | 'end';
  /** Content, or render prop that receives close() for popovers that close on select */
  children: ReactNode | ((helpers: { close: () => void }) => ReactNode);
}

/** 'default' = button with border; 'plain' = no border, hover bg only (Mermaid-style) */
export type PopoverOptionVariant = 'default' | 'plain';

export interface PopoverOptionButtonProps {
  isSelected: boolean;
  onClick: () => void;
  tooltip: string;
  className?: string;
  children: ReactNode;
  /** @default 'default' */
  variant?: PopoverOptionVariant;
}
