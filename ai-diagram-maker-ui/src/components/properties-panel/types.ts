/**
 * Type definitions for Bottom Properties Panel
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
