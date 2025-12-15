"use client";

import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { FieldEditor } from '../editors/FieldEditor';
import { NodeEditor } from '../editors/NodeEditor';
import { EdgeEditor } from '../editors/EdgeEditor';
import { MarkdownEditor } from '../editors/MarkdownEditor';
import { LayerNodeEditor } from '../editors/LayerNodeEditor';
import { LayeredNodeEditor } from '../editors/LayeredNodeEditor';

interface D2WidgetPanelContentProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export function D2WidgetPanelContent({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram, diagramType }: D2WidgetPanelContentProps) {
    // Check if this is a layer node. Only use the layered editor when the
    // parser explicitly marked this node as a layer node (i.e., it contains
    // nested child blocks). Avoid using the global `isLayerDiagram` flag
    // alone to prevent misclassifying flowchart or sequence nodes as layered.
    const parsedNodeIsLayer = element.type === 'node' && Boolean((element.data as D2Node).isLayerNode);
    // Force node editor for class diagrams. Use layered editor only when
    // the parser detected a layer node for this specific element.
    const isLayerNode = element.type === 'node' && (diagramType === 'class' ? false : parsedNodeIsLayer);

    return (
        <div className="flex-1 overflow-y-auto px-4 py-4">
            {element.type === 'field' && (
                <FieldEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} />
            )}
            {element.type === 'node' && isLayerNode && (() => {
                const nodeData: D2Node = (element.data as D2Node) || {} as D2Node;
                // If parser detected nested children, prefer the layered editor
                if (Array.isArray(nodeData.nestedChildren) && nodeData.nestedChildren.length > 0) {
                    return <LayeredNodeEditor element={element} onChange={onChange} />;
                }
                return <LayerNodeEditor element={element} onChange={onChange} />;
            })()}
            {element.type === 'node' && !isLayerNode && (
                <NodeEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} diagramType={diagramType} />
            )}
            {element.type === 'edge' && (
                <EdgeEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} diagramType={diagramType} />
            )}
            {element.type === 'markdown' && (
                <MarkdownEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} diagramType={diagramType} />
            )}
        </div>
    );
}
