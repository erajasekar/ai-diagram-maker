"use client";

import type { D2Node } from '@/lib/d2-parser/types';
import type { D2WidgetPanelContentProps } from '../types/panel-types';
import { FieldEditor } from '../editors/FieldEditor';
import { NodeEditor } from '../editors/NodeEditor';
import { EdgeEditor } from '../editors/EdgeEditor';
import { MarkdownEditor } from '../editors/MarkdownEditor';
import { LayerNodeEditor } from '../editors/LayerNodeEditor';
import { LayeredNodeEditor } from '../editors/MultiLayeredNodeEditor';

export function D2WidgetPanelContent({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram, diagramType, d2Code }: D2WidgetPanelContentProps) {

    const parsedNodeIsLayer = element.type === 'node' && Boolean((element.data as D2Node).isLayerNode);

    const isLayerNode = element.type === 'node' && (diagramType === 'class' ? false : parsedNodeIsLayer);

    return (
        <div className="flex-1 overflow-y-auto px-4 py-4">
            {element.type === 'field' && (
                <FieldEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} />
            )}
            {element.type === 'node' && isLayerNode && (() => {
                const nodeData: D2Node = (element.data as D2Node) || {} as D2Node;
                // For ERD diagrams (sql_table), use the LayeredNodeEditor (simplified ERD editor)
                // For all other layer diagrams, use LayerNodeEditor (with accordion for nested children)
                if (nodeData.shape === 'sql_table') {
                    return <LayeredNodeEditor element={element} onChange={onChange} d2Code={d2Code} />;
                }
                return <LayerNodeEditor element={element} onChange={onChange} d2Code={d2Code} />;
            })()}
            {element.type === 'node' && !isLayerNode && (
                <NodeEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} diagramType={diagramType} d2Code={d2Code} />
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
