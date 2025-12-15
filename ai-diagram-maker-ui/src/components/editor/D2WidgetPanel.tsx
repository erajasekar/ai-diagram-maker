"use client";

import { useState, useEffect } from 'react';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import { useD2ElementParser } from './hooks/useD2ElementParser';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { generateUpdatedD2Code, generateMarkdownCode } from '@/lib/d2-parser/generator';
import { D2WidgetPanelHeader } from './panel/D2WidgetPanelHeader';
import { D2WidgetPanelContent } from './panel/D2WidgetPanelContent';
import { D2WidgetPanelFooter } from './panel/D2WidgetPanelFooter';
import { isStructuredDiagram, isSequenceDiagram, isLayerDiagram, isFlowchartDiagram, isUMLClassDiagram } from '@/lib/d2-parser/diagram-type-detector';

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
    const [modifiedElement, setModifiedElement] = useState<D2Element | null>(null);
    const [hasChanges, setHasChanges] = useState(false);

    const isStructured = isStructuredDiagram(d2Code);
    const isSequence = isSequenceDiagram(d2Code);
    const isLayer = isLayerDiagram(d2Code);



    // Determine diagram type early so the element parser and synthetic finder
    // can tailor behavior (e.g., sequence diagrams need synthetic node defaults)
    let diagramType: string | undefined = undefined;
    if (d2Code.includes('sql_table')) diagramType = 'erd';
    // Prefer layer detection when appropriate, but avoid classifying a
    // diagram as 'layer' when it appears to be a flowchart. Flowchart
    // diagrams should use the simple Node editor for parent boxes.
    // Also avoid treating structured diagrams (ER / UML class) as layer.
    else if (isLayer && !isStructured) diagramType = 'layer';
    // Sequence diagrams should be detected before flowchart detection to avoid
    // misclassification when diagram contains basic shape keywords.
    else if (isSequenceDiagram(d2Code)) diagramType = 'sequence';
    else if (isFlowchartDiagram(d2Code)) diagramType = 'flowchart';
    else if (isUMLClassDiagram(d2Code)) diagramType = 'class';

    const { element, blockInfo } = useD2ElementParser(d2Code, selectedDiagramId, isTextSelection, diagramType);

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

        // Always ensure shape: 'rectangle' for sequence diagram nodes
        let elementToSave = modifiedElement;
        if (diagramType === 'sequence' && modifiedElement.type === 'node') {
            const node = { ...(modifiedElement.data as D2Node) };
            if (!node.shape) node.shape = 'rectangle';
            elementToSave = { ...modifiedElement, data: node };
        }
        const updatedCode = blockInfo.synthetic && blockInfo.insertAtLine !== undefined
            ? (() => {
                const insertIdx = Math.max(0, blockInfo.insertAtLine);
                const lines = d2Code.split(/\r?\n/);

                if (elementToSave.type === 'markdown') {
                    const md = elementToSave.data as import('@/lib/d2-parser/types').D2MarkdownBlock;
                    const mdCode = generateMarkdownCode(md);
                    const newLines = [...lines.slice(0, insertIdx), mdCode, ...lines.slice(insertIdx)];
                    return newLines.join('\n');
                }

                // Default: build node block
                const name = elementToSave.id;
                let label = name;
                let shape = '';
                let style = {};
                if (elementToSave.type === 'node') {
                    const node = elementToSave.data as import('@/lib/d2-parser/types').D2Node;
                    label = node.label || name;
                    shape = node.shape || '';
                    style = node.style || {};
                }

                const blockLines = [`${name}: {`];
                if (label && label !== name) blockLines.push(`  label: "${label}"`);
                if (shape) blockLines.push(`  shape: ${shape}`);
                Object.entries(style).forEach(([key, value]) => {
                    if (value !== undefined && value !== null && value !== '') {
                        blockLines.push(`  style.${key}: ${typeof value === 'string' ? '"' + value + '"' : value}`);
                    }
                });
                blockLines.push('}');
                const newLines = [...lines.slice(0, insertIdx), ...blockLines, ...lines.slice(insertIdx)];
                return newLines.join('\n');
            })()
            : generateUpdatedD2Code(d2Code, elementToSave, blockInfo.startLine, blockInfo.endLine);

        onCodeUpdate(updatedCode);
        setHasChanges(false);

        try {
            const parsed = parseD2Element(
                updatedCode,
                blockInfo.startLine,
                blockInfo.endLine,
                selectedDiagramId || '',
                diagramType
            );
            if (parsed) {
                setModifiedElement(JSON.parse(JSON.stringify(parsed)));
            }
        } catch {
        }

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
            <D2WidgetPanelContent element={modifiedElement} onChange={handleElementUpdate} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} />
            <D2WidgetPanelFooter hasChanges={hasChanges} onSave={handleSave} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} />
        </div>
    );
}
