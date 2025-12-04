/**
 * D2 Element Widget Panel
 * Right-side panel that displays editable properties for selected D2 elements
 */

"use client";

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { extractHighlightedBlock } from '@/lib/d2-parser/extractor';
import { generateUpdatedD2Code, deleteD2Element } from '@/lib/d2-parser/generator';
import type { D2Element } from '@/lib/d2-parser/types';
import { FieldEditor } from './editors/FieldEditor';
import { NodeEditor } from './editors/NodeEditor';
import { EdgeEditor } from './editors/EdgeEditor';
import { MarkdownEditor } from './editors/MarkdownEditor';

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
    const [element, setElement] = useState<D2Element | null>(null);
    const [modifiedElement, setModifiedElement] = useState<D2Element | null>(null);
    const [hasChanges, setHasChanges] = useState(false);
    const [blockInfo, setBlockInfo] = useState<{ startLine: number; endLine: number; synthetic?: boolean; insertAtLine?: number } | null>(null);

    // Parse the selected element when selection changes
    useEffect(() => {
        if (!selectedDiagramId || !d2Code) {
            setElement(null);
            setModifiedElement(null);
            setHasChanges(false);
            setBlockInfo(null);
            return;
        }

        console.log('🔍 D2WidgetPanel: Trying to extract element for:', selectedDiagramId);

        // Extract the highlighted block
        const extracted = extractHighlightedBlock(d2Code, selectedDiagramId, isTextSelection);
        if (!extracted) {
            console.warn('⚠️ D2WidgetPanel: Failed to extract block for:', selectedDiagramId);

            // Try synthetic participant fallback for sequence diagram participants
            try {
                console.log('🔧 D2WidgetPanel: Attempting synthetic fallback for:', selectedDiagramId);
                const raw = String(selectedDiagramId || '');
                const parts = raw.split('::').filter(Boolean);
                const candidate = parts.length ? parts[parts.length - 1].replace(/"/g, '').trim() : '';
                console.log('🔧 D2WidgetPanel: Extracted candidate participant:', candidate);
                if (candidate) {
                    // look for an edge line that mentions this participant (quoted or unquoted)
                    const lines = d2Code.split(/\r?\n/);
                    // If the selectedDiagramId included a quoted label (the edge text), prefer lines that include it
                    const labelMatch = raw.match(/"([^"]+)"/);
                    const labelCandidate = labelMatch ? labelMatch[1].trim() : '';

                    let foundLine = -1;

                    if (labelCandidate) {
                        // First pass: find an edge line that contains both participant and the clicked label text
                        for (let i = 0; i < lines.length; i++) {
                            const ln = lines[i];
                            if ((ln.includes('->') || ln.includes('-->') || ln.includes('<-') || ln.includes('<--')) && ln.includes(candidate) && ln.includes(labelCandidate)) {
                                console.log('🔧 D2WidgetPanel: Found exact edge match at line', i + 1, ':', ln);
                                foundLine = i;
                                break;
                            }
                        }
                    }

                    if (foundLine === -1) {
                        // Fallback: first edge that mentions the participant
                        for (let i = 0; i < lines.length; i++) {
                            const ln = lines[i];
                            if ((ln.includes('->') || ln.includes('-->') || ln.includes('<-') || ln.includes('<--')) && ln.includes(candidate)) {
                                console.log('🔧 D2WidgetPanel: Found candidate at line', i + 1, ':', ln);
                                foundLine = i; // 0-based
                                break;
                            }
                        }
                    }

                    if (foundLine >= 0) {

                        console.log('🔁 D2WidgetPanel: Opening synthetic node for participant:', candidate, 'found in edge at line', foundLine + 1);

                        const syntheticElement: D2Element = {
                            type: 'node',
                            id: candidate,
                            range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: 0 } },
                            data: {
                                id: candidate,
                                label: candidate,
                                range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: 0 } }
                            } as any
                        };

                        setElement(syntheticElement);
                        setModifiedElement(JSON.parse(JSON.stringify(syntheticElement)));
                        setHasChanges(false);
                        setBlockInfo({ startLine: -1, endLine: -1, synthetic: true, insertAtLine: foundLine });
                        return;
                    }
                }
            } catch (e) {
                console.warn('⚠️ D2WidgetPanel: Synthetic fallback error', e);
            }

            setElement(null);
            setModifiedElement(null);
            setBlockInfo(null);
            return;
        }

        // If the user clicked a quoted label (edge text) prefer an extracted block that contains that exact label.
        const rawSel = String(selectedDiagramId || '');
        // Derive clicked label from either a quoted string or the text after :: (unquoted)
        let clickedLabel = '';
        const quotedMatch = rawSel.match(/"([^"]+)"/);
        if (quotedMatch) {
            clickedLabel = quotedMatch[1].trim();
        } else {
            // If selection contains ::, the text after it is often the label (unquoted)
            const afterParts = rawSel.split('::');
            if (afterParts.length > 1) {
                // join back in case '::' appears more than once, then trim any occurrence index like [1]
                clickedLabel = afterParts.slice(1).join('::').trim().replace(/\[\d+\]\s*$/, '').trim();
                // strip surrounding quotes if present and extra parentheses
                clickedLabel = clickedLabel.replace(/^\(|\)$/g, '').replace(/^['"]|['"]$/g, '').trim();
            }
        }

        let finalExtract = extracted;
        if (clickedLabel && !extracted.code.includes(clickedLabel)) {
            // Search the full code for an edge line that contains the exact clicked label text.
            const allLines = d2Code.split(/\r?\n/);
            for (let i = 0; i < allLines.length; i++) {
                const ln = allLines[i];
                if (!(ln.includes('->') || ln.includes('-->') || ln.includes('<-') || ln.includes('<--'))) continue;

                // Match either the raw clicked label or the quoted variant in source
                const hasRaw = clickedLabel && ln.includes(clickedLabel);
                const hasQuoted = clickedLabel && (ln.includes(`"${clickedLabel}"`) || ln.includes(`'${clickedLabel}'`));

                if (hasRaw || hasQuoted) {
                    console.log('🔎 D2WidgetPanel: Found a closer edge match for clicked label at line', i + 1, ':', ln.trim());
                    finalExtract = { code: ln.trim(), startLine: i, endLine: i };
                    break;
                }
            }
        }

        // If no clicked label but an occurrence index like [1] was provided, prefer the Nth matching edge occurrence
        if (!clickedLabel) {
            const occMatch = rawSel.match(/\[(\d+)\]\s*$/);
            if (occMatch) {
                const occIndex = parseInt(occMatch[1], 10);
                if (!isNaN(occIndex) && occIndex > 0) {
                    // derive simple participant pair from selection: remove index, parens and any ::suffix
                    const simple = rawSel.replace(/\[\d+\]/g, '').replace(/^\(|\)$/g, '').split('::')[0].trim();
                    // split into source/target
                    const parts = simple.split(/->|<-|<->|-->|--/).map(s => s.trim()).filter(Boolean);
                    if (parts.length === 2) {
                        const allLines = d2Code.split(/\r?\n/);
                        const matches: number[] = [];
                        for (let i = 0; i < allLines.length; i++) {
                            const ln = allLines[i];
                            if ((ln.includes('->') || ln.includes('-->') || ln.includes('<-') || ln.includes('<--')) && ln.includes(parts[0]) && ln.includes(parts[1])) {
                                matches.push(i);
                            }
                        }

                        if (matches.length >= occIndex) {
                            const chosen = matches[occIndex - 1];
                            console.log('🔎 D2WidgetPanel: Using occurrence', occIndex, 'for edge at line', chosen + 1, ':', allLines[chosen].trim());
                            finalExtract = { code: allLines[chosen].trim(), startLine: chosen, endLine: chosen };
                        }
                    }
                }
            }
        }

        console.log('✅ D2WidgetPanel: Extracted block:', finalExtract);
        setBlockInfo({ startLine: finalExtract.startLine, endLine: finalExtract.endLine });

        // Parse the element
        const parsed = parseD2Element(
            d2Code,
            finalExtract.startLine,
            finalExtract.endLine,
            selectedDiagramId
        );

        if (parsed) {
            console.log('✅ D2WidgetPanel: Parsed element:', parsed.type, parsed.id);
            setElement(parsed);
            setModifiedElement(JSON.parse(JSON.stringify(parsed))); // Deep clone
            setHasChanges(false);
        } else {
            console.warn('⚠️ D2WidgetPanel: Failed to parse element for:', selectedDiagramId);
            setElement(null);
            setModifiedElement(null);
        }
    }, [d2Code, selectedDiagramId, isTextSelection]);

    // Handle element updates
    const handleElementUpdate = (updatedElement: D2Element) => {
        setModifiedElement(updatedElement);
        setHasChanges(true);
    };

    // Handle save
    const handleSave = () => {
        if (!modifiedElement || !blockInfo) {
            return;
        }

        // If this is a synthetic participant (not present in source), insert a node declaration
        if (blockInfo.synthetic && blockInfo.insertAtLine !== undefined) {
            const name = (modifiedElement.data as any).id || modifiedElement.id;
            const label = (modifiedElement.data as any).label || name;
            const lines = d2Code.split(/\r?\n/);
            const insertIdx = Math.max(0, blockInfo.insertAtLine); // insert before the edge line
            const newNodeLine = label !== name ? `${name}: "${label}"` : `${name}`;
            const newLines = [...lines.slice(0, insertIdx), newNodeLine, ...lines.slice(insertIdx)];
            const updatedCode = newLines.join('\n');
            onCodeUpdate(updatedCode);
            setHasChanges(false);
            // close panel after inserting
            onClose();
            return;
        }

        const updatedCode = generateUpdatedD2Code(
            d2Code,
            modifiedElement,
            blockInfo.startLine,
            blockInfo.endLine
        );

        onCodeUpdate(updatedCode);
        setHasChanges(false);
    };

    // Handle delete
    const handleDelete = () => {
        if (!blockInfo) {
            return;
        }

        const updatedCode = deleteD2Element(
            d2Code,
            blockInfo.startLine,
            blockInfo.endLine
        );

        onCodeUpdate(updatedCode);
        onClose();
    };

    if (!element || !modifiedElement) {
        return null;
    }

    return (
        <div className="w-80 border-l border-border bg-background flex flex-col h-full">
            {/* Header */}
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold text-sm">
                    {element.type === 'field' && 'Edit Field'}
                    {element.type === 'node' && 'Edit Node'}
                    {element.type === 'edge' && 'Edit Connection'}
                    {element.type === 'markdown' && 'Edit Markdown'}
                </h3>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={onClose}
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
                {element.type === 'field' && (
                    <FieldEditor
                        element={modifiedElement}
                        onChange={handleElementUpdate}
                    />
                )}
                {element.type === 'node' && (
                    <NodeEditor
                        element={modifiedElement}
                        onChange={handleElementUpdate}
                    />
                )}
                {element.type === 'edge' && (
                    <EdgeEditor
                        element={modifiedElement}
                        onChange={handleElementUpdate}
                    />
                )}
                {element.type === 'markdown' && (
                    <MarkdownEditor
                        element={modifiedElement}
                        onChange={handleElementUpdate}
                    />
                )}
            </div>

            {/* Footer with actions */}
            <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-2">
                <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDelete}
                    className="text-xs"
                >
                    Delete
                </Button>
                <Button
                    variant={hasChanges ? "default" : "secondary"}
                    size="sm"
                    disabled={!hasChanges}
                    onClick={handleSave}
                    className="text-xs"
                >
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
