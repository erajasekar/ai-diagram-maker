/**
 * D2 Element Widget Panel
 * Right-side panel that displays editable properties for selected D2 elements
 */

"use client";

import { useState, useEffect } from 'react';
import type { D2Element } from '@/lib/d2-parser/types';
import { useD2ElementParser } from './hooks/useD2ElementParser';
import { handleSaveElement } from './utils/d2ElementHandlers';
import { D2WidgetPanelHeader } from './panel/D2WidgetPanelHeader';
import { D2WidgetPanelContent } from './panel/D2WidgetPanelContent';
import { D2WidgetPanelFooter } from './panel/D2WidgetPanelFooter';
import { isStructuredDiagram, isSequenceDiagram, isLayerDiagram } from '@/lib/d2-parser/diagram-type-detector';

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

        handleSaveElement(d2Code, modifiedElement, blockInfo, onCodeUpdate);
        setHasChanges(false);

        if (blockInfo.synthetic) {
            onClose();
        }
    };

    if (!element || !modifiedElement) {
        return null;
    }

    return (
        <div className="w-80 border-l border-border bg-background flex flex-col h-full">
            <D2WidgetPanelHeader element={element} onClose={onClose} />
            <D2WidgetPanelContent element={modifiedElement} onChange={handleElementUpdate} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} />
            <D2WidgetPanelFooter hasChanges={hasChanges} onSave={handleSave} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} />
        </div>
    );
}
