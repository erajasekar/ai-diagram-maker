/**
 * D2 Widget Panel Content Component
 */

"use client";

import type { D2Element } from '@/lib/d2-parser/types';
import { FieldEditor } from '../editors/FieldEditor';
import { NodeEditor } from '../editors/NodeEditor';
import { EdgeEditor } from '../editors/EdgeEditor';
import { MarkdownEditor } from '../editors/MarkdownEditor';

interface D2WidgetPanelContentProps {
    element: D2Element;
    onChange: (element: D2Element) => void;
    isStructuredDiagram: boolean;
    isSequenceDiagram?: boolean;
    isLayerDiagram?: boolean;
    diagramType?: string;
}

export function D2WidgetPanelContent({ element, onChange, isStructuredDiagram, isSequenceDiagram, isLayerDiagram, diagramType }: D2WidgetPanelContentProps) {
    return (
        <div className="flex-1 overflow-y-auto px-4 py-4">
            {element.type === 'field' && (
                <FieldEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} />
            )}
            {element.type === 'node' && (
                <NodeEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} />
            )}
            {element.type === 'edge' && (
                <EdgeEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} diagramType={diagramType} />
            )}
            {element.type === 'markdown' && (
                <MarkdownEditor element={element} onChange={onChange} isStructuredDiagram={isStructuredDiagram} isSequenceDiagram={isSequenceDiagram} isLayerDiagram={isLayerDiagram} />
            )}
        </div>
    );
}
