/**
 * Type definitions for D2 editor components
 */

import type { D2Element, D2Node, D2Field } from '@/lib/d2-parser/types';

export interface NodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
    d2Code?: string; // Full D2 code for nested node detection
}

export interface EdgeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    isStructuredDiagram?: boolean;
    diagramType?: string;
}

export interface FieldEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export interface MarkdownEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram?: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export interface LayerNodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    d2Code?: string; // Full D2 code for nested node detection
}

export interface LayeredNodeEditorProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    d2Code?: string; // Full D2 code for nested node detection
}

export interface FieldListProps {
    fields: D2Field[];
    onFieldsChange: (fields: D2Field[]) => void;
    isStructuredDiagram?: boolean;
}

export interface NestedChildEditorProps {
    child: D2Node;
    childIndex: number;
    parentNodeId: string;
    isER: boolean;
    onUpdate: (index: number, updates: Partial<D2Node>) => void;
    onStyleUpdate: (index: number, key: string, value: string | number) => void;
}

export interface ChildrenMarkdownEditorProps {
    childNodes: D2Node[];
    onMarkdownUpdate: (childIndex: number, content: string) => void;
}

export interface LayerChildAccordionProps {
    items: D2Node[];
    parentNodeId: string;
    onUpdate: (childIndex: number, updates: Partial<D2Node>) => void;
    onStyleUpdate: (childIndex: number, key: string, value: string | number) => void;
    onMarkdownUpdate: (childIndex: number, content: string) => void;
    d2Code?: string; // Full D2 code for accurate container detection
}
