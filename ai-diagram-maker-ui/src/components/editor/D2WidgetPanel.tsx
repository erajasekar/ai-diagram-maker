/**
 * D2 Element Widget Panel
 * Right-side panel that displays editable properties for selected D2 elements
 */

"use client";

import { useState, useEffect } from 'react';
import type { D2Element } from '@/lib/d2-parser/types';
import { useD2ElementParser } from './hooks/useD2ElementParser';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { generateUpdatedD2Code } from '@/lib/d2-parser/generator';
import { handleSaveElement } from './utils/d2ElementHandlers';
import { D2WidgetPanelHeader } from './panel/D2WidgetPanelHeader';
import { D2WidgetPanelContent } from './panel/D2WidgetPanelContent';
import { D2WidgetPanelFooter } from './panel/D2WidgetPanelFooter';
import { isStructuredDiagram, isSequenceDiagram, isLayerDiagram, isFlowchartDiagram } from '@/lib/d2-parser/diagram-type-detector';

interface D2WidgetPanelProps {
    d2Code: string;
    selectedDiagramId: string | null;
    isTextSelection: boolean;
    onCodeUpdate: (newCode: string) => void;
    onClose: () => void;
}

export function D2WidgetPanel({
    d2Code,
    selectedDiagramId,
    isTextSelection,
    onCodeUpdate,
    onClose
}: D2WidgetPanelProps) {
    const { element, blockInfo } = useD2ElementParser(d2Code, selectedDiagramId, isTextSelection);
    const [modifiedElement, setModifiedElement] = useState<D2Element | null>(null);
    const [hasChanges, setHasChanges] = useState(false);
    const isStructured = isStructuredDiagram(d2Code);
    const isSequence = isSequenceDiagram(d2Code);
    const isLayer = isLayerDiagram(d2Code);

    useEffect(() => {
        if (element) {
            setModifiedElement(JSON.parse(JSON.stringify(element)));
            setHasChanges(false);
        } else {
            setModifiedElement(null);
            setHasChanges(false);
        }
    }, [element]);

    const handleElementUpdate = (updatedElement: D2Element) => {
        setModifiedElement(updatedElement);
        setHasChanges(true);
    };

    const handleSave = () => {
        if (!modifiedElement || !blockInfo) return;

        // Generate the updated code first so we can re-parse it
        const updatedCode = blockInfo.synthetic && blockInfo.insertAtLine !== undefined
            ? (() => {
                const name = (modifiedElement.data as any).id || modifiedElement.id;
                const label = (modifiedElement.data as any).label || name;
                const lines = d2Code.split(/\r?\n/);
                const insertIdx = Math.max(0, blockInfo.insertAtLine);
                const newNodeLine = label !== name ? `${name}: "${label}"` : `${name}`;
                const newLines = [...lines.slice(0, insertIdx), newNodeLine, ...lines.slice(insertIdx)];
                return newLines.join('\n');
            })()
            : generateUpdatedD2Code(d2Code, modifiedElement, blockInfo.startLine, blockInfo.endLine);

        // Notify parent with updated code
        onCodeUpdate(updatedCode);
        setHasChanges(false);

        // Re-parse the UPDATED code immediately to refresh the panel's values
        try {
            // Parse using the same block range so we re-extract the element from the new code
            const parsed = parseD2Element(
                updatedCode,
                blockInfo.startLine,
                blockInfo.endLine,
                selectedDiagramId || ''
            );
            if (parsed) {
                setModifiedElement(JSON.parse(JSON.stringify(parsed)));
            }
        } catch (e) {
            // ignore parse errors here; the main update has already been emitted
        }

        if (blockInfo.synthetic) {
            onClose();
        }
    };

    if (!element || !modifiedElement) {
        return null;
    }

    // Detect diagram type string (e.g. 'erd', 'uml', 'flowchart', etc.)
    let diagramType: string | undefined = undefined;
    if (d2Code.includes('sql_table')) diagramType = 'erd';
    else if (isFlowchartDiagram(d2Code)) diagramType = 'flowchart';
    // Add more heuristics as needed for other types

    return (
        <div className="w-80 border-l border-border bg-background flex flex-col h-full">
            <D2WidgetPanelHeader element={element} onClose={onClose} />
            <D2WidgetPanelContent element={modifiedElement} onChange={handleElementUpdate} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} />
            <D2WidgetPanelFooter hasChanges={hasChanges} onSave={handleSave} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} />
        </div>
    );
}
