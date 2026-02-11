/**
 * Type definitions for D2 Widget Panel editor components
 */

import type { D2Element } from '@/lib/d2-parser/types';
import type { DiagramType } from '@/lib/d2-parser/constants/diagram-edit-info';

export interface D2WidgetPanelProps {
    d2Code: string;
    selectedDiagramId: string | null;
    isTextSelection: boolean;
    onCodeUpdate: (newCode: string) => void;
    onClose: () => void;
    // Font size mode
    fontSizeMode?: boolean;
    // font size is applied via the standard Save flow
}

export interface D2WidgetPanelHeaderProps {
    element: D2Element;
    onClose: () => void;
}

export interface D2WidgetPanelContentProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: DiagramType;
    selectedDiagramId?: string | null;
    isTextSelection?: boolean;
    d2Code?: string; // Full D2 code for nested node detection
}

export interface D2WidgetPanelFooterProps {
    hasChanges: boolean;
    onSave: () => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: DiagramType;
    // true when the font-size editor is being displayed
    fontSizeMode?: boolean;
}
