/**
 * Type definitions for properties panel components
 */

import type { D2Element } from '@/lib/d2-parser/types';
import type { BlockInfo } from '@/components/editor/hooks/useD2ElementParser';

export interface BottomPropertiesPanelProps {
  d2Code: string;
  selectedDiagramId: string | null;
  isTextSelection: boolean;
  onCodeUpdate: (newCode: string) => void;
  diagramType?: string;
  embedded?: boolean;
}

export interface PropertiesBarProps {
  d2Code: string;
  element: D2Element;
  blockInfo: BlockInfo;
  onCodeUpdate: (newCode: string) => void;
}

export interface PopoverTriggerButtonProps {
  children: React.ReactNode;
  label?: string;
  className?: string;
}

export interface ColorPickerPopoverProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  icon?: React.ReactNode;
}

export interface StrokeWidthPopoverProps {
  value: string;
  onChange: (value: string) => void;
}

export interface LineStylePopoverProps {
  value: string;
  onChange: (value: string) => void;
}

export interface ArrowStylePopoverProps {
  value: string;
  onChange: (value: string) => void;
}

export interface ShapeSelectPopoverProps {
  value: string;
  onChange: (value: string) => void;
  /** When true, hide 'image' shape (D2 requires icon URL for shape: image) */
  hideImageShape?: boolean;
}

export interface MarkdownEditPopoverProps {
  value: string;
  onChange: (value: string) => void;
}

export interface MarkdownEditDialogProps {
  value: string;
  onChange: (value: string) => void;
  previewLabel?: string;
}

export interface LabelEditDialogProps {
  value: string;
  onChange: (value: string) => void;
  truncateAt?: number;
}
