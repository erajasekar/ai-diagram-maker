"use client";

import { useState, useEffect } from 'react';
import type { D2Element, D2Node, D2MarkdownBlock } from '@/lib/d2-parser/types';
import type { D2WidgetPanelProps } from './types/panel-types';
import { useD2ElementParser } from './hooks/useD2ElementParser';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { generateUpdatedD2Code, generateMarkdownCode } from '@/lib/d2-parser/generator';
import { D2WidgetPanelHeader } from './panel/D2WidgetPanelHeader';
import { D2WidgetPanelContent } from './panel/D2WidgetPanelContent';
import { D2WidgetPanelFooter } from './panel/D2WidgetPanelFooter';
import { isStructuredDiagram, isSequenceDiagram, isLayerDiagram, getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { FontSizeEditor } from './editors/FontSizeEditor';
import type { FontSizeSettings } from '@/types/font-size';
import { applyFontSizeToD2Code } from '@/lib/d2-font-size-utils';
import { X } from 'lucide-react';

export function D2WidgetPanel({
    d2Code,
    selectedDiagramId,
    isTextSelection,
    onCodeUpdate,
    onClose,
    fontSizeMode = false,
}: D2WidgetPanelProps) {
    const [modifiedElement, setModifiedElement] = useState<D2Element | null>(null);
    const [hasChanges, setHasChanges] = useState(false);
    const [fontSizeSettings, setFontSizeSettings] = useState<FontSizeSettings | null>(null);

    const isStructured = isStructuredDiagram(d2Code);
    const isSequence = isSequenceDiagram(d2Code);
    const isLayer = isLayerDiagram(d2Code);

    // Use centralized diagram type detection
    const diagramType = getDiagramType(d2Code);


    const { element, blockInfo } = useD2ElementParser(d2Code, selectedDiagramId, isTextSelection, diagramType);

    useEffect(() => {
        if (element) {
            setModifiedElement(JSON.parse(JSON.stringify(element)));
            setHasChanges(false);
        } else {
            setModifiedElement(null);
            setHasChanges(false);
        }
    }, [element, selectedDiagramId]);

    const handleElementUpdate = (updatedElement: D2Element) => {
        setModifiedElement(updatedElement);
        setHasChanges(true);
    };

    const handleFontSizeSettingsChange = (settings: FontSizeSettings) => {
        setFontSizeSettings(settings);
        setHasChanges(true);
    };

    const handleSaveForFontSize = () => {
        if (!fontSizeSettings) return;
        try {
            const updatedCode = applyFontSizeToD2Code(d2Code, fontSizeSettings);
            onCodeUpdate(updatedCode);
            setHasChanges(false);
        } catch (e) {
            // swallow errors; parent may show feedback
            console.error('Failed to apply font size settings', e);
        }
    };

    const handleSave = () => {
        if (!modifiedElement || !blockInfo) return;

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
                    const md = elementToSave.data as D2MarkdownBlock;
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
                    const node = elementToSave.data as D2Node;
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

    // Render font size mode
    if (fontSizeMode) {
        return (
            <div className="w-80 border-l border-border bg-background flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                    <h3 className="text-sm font-semibold">Font Size Settings</h3>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-4 py-4">
                    <FontSizeEditor
                        d2Code={d2Code}
                        onSettingsChange={handleFontSizeSettingsChange}
                    />
                </div>

                {/* Footer (use same Save flow) */}
                <D2WidgetPanelFooter hasChanges={hasChanges} onSave={handleSaveForFontSize} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} fontSizeMode={true} />
            </div>
        );
    }

    if (!element || !modifiedElement) {
        return null;
    }


    return (
        <div className="w-80 border-l border-border bg-background flex flex-col h-full">
            <D2WidgetPanelHeader element={element} onClose={onClose} />
            <D2WidgetPanelContent
                element={modifiedElement}
                onChange={handleElementUpdate}
                isStructuredDiagram={isStructured}
                isSequenceDiagram={isSequence}
                isLayerDiagram={isLayer}
                diagramType={diagramType}
                selectedDiagramId={selectedDiagramId}
                isTextSelection={isTextSelection}
                d2Code={d2Code}
            />
            <D2WidgetPanelFooter hasChanges={hasChanges} onSave={handleSave} isStructuredDiagram={isStructured} isSequenceDiagram={isSequence} isLayerDiagram={isLayer} diagramType={diagramType} fontSizeMode={false} />
        </div>
    );
}
