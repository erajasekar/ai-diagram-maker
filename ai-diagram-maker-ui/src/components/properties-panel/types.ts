/**
 * Type definitions for properties panel components
 */

import type { ReactNode } from 'react';
import type { D2Element } from '@/lib/d2-parser/types';
import type { BlockInfo } from '@/components/editor/hooks/useD2ElementParser';

export interface BottomPropertiesPanelProps {
  d2Code: string;
  selectedDiagramId: string | null;
  isTextSelection: boolean;
  onCodeUpdate: (newCode: string) => void;
  diagramType?: string;
  embedded?: boolean;
  /** When provided with embedded=true, inserted between label and shape/color controls (toolbar buttons) */
  toolbarMiddle?: ReactNode;
  /** When provided with embedded=true, rendered before the label (e.g. grip/drag handle). Order becomes: toolbarLeft, label, spacer, toolbarMiddle, shape/color */
  toolbarLeft?: ReactNode;
  /** When embedded=true, icon group (add/change/remove icon) — after label, before first divider */
  toolbarIconGroup?: ReactNode;
  /** When embedded=true, content after shape selector (e.g. shadow button) */
  toolbarAfterShape?: ReactNode;
  /** When embedded=true, container group (move/remove/delete container) — after shape group, before fill/stroke */
  toolbarContainerGroup?: ReactNode;
  /** When embedded=true, end action (e.g. delete node) — after fill/stroke/width, after final divider */
  toolbarEnd?: ReactNode;
  /** When embedded=true, passed to EdgePropertiesBar as toolbarMiddle (e.g. animate button). Only used when element type is edge. */
  edgeToolbarMiddle?: ReactNode;
}

export interface PropertiesBarProps {
  d2Code: string;
  element: D2Element;
  blockInfo: BlockInfo;
  onCodeUpdate: (newCode: string) => void;
  /** When set (e.g. 'ghost'), popover triggers use this variant for borderless toolbar look */
  embeddedTriggerVariant?: 'outline' | 'ghost';
  /** When provided (embedded toolbar), rendered before the label — e.g. grip for drag-to-reposition */
  toolbarLeft?: ReactNode;
  /** When provided (embedded toolbar), render after label — e.g. animate/delete for edges */
  toolbarMiddle?: ReactNode;
  /** When provided (embedded toolbar), render at end of bar — e.g. delete connection */
  toolbarEnd?: ReactNode;
}

export interface NodePropertiesBarProps extends PropertiesBarProps {
  /** When provided (embedded toolbar), render label first, then this content, then shape/color controls */
  toolbarMiddle?: ReactNode;
  /** When provided (embedded toolbar), render before the label so order is: toolbarLeft, label, spacer, toolbarMiddle, shape/color */
  toolbarLeft?: ReactNode;
  /** When embedded: icon group (add/remove/change icon) after label */
  toolbarIconGroup?: ReactNode;
  /** When embedded: content after shape selector (e.g. shadow) */
  toolbarAfterShape?: ReactNode;
  /** When embedded: container group after shape group */
  toolbarContainerGroup?: ReactNode;
  /** When embedded: end action (e.g. delete node) after fill/stroke/width */
  toolbarEnd?: ReactNode;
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
  triggerVariant?: 'outline' | 'ghost';
}

export interface StrokeWidthPopoverProps {
  value: string;
  onChange: (value: string) => void;
  triggerVariant?: 'outline' | 'ghost';
}

export interface LineStylePopoverProps {
  value: string;
  onChange: (value: string) => void;
  triggerVariant?: 'outline' | 'ghost';
}

export interface ArrowStylePopoverProps {
  value: string;
  onChange: (value: string) => void;
  triggerVariant?: 'outline' | 'ghost';
}

export interface ShapeSelectPopoverProps {
  value: string;
  onChange: (value: string) => void;
  /** When true, hide 'image' shape (D2 requires icon URL for shape: image) */
  hideImageShape?: boolean;
  triggerVariant?: 'outline' | 'ghost';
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
