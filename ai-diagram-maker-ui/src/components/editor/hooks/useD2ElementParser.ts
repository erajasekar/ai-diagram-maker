import { useEffect, useState } from 'react';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { extractHighlightedBlock } from '@/lib/d2-parser/extractor';
import type { D2Element, D2Node } from '@/lib/d2-parser/types';
import {
    findSyntheticElement,
    findClickedLabelExtract,
    findOccurrenceExtract,
} from '../utils/d2ElementExtractor';

export interface BlockInfo {
    startLine: number;
    endLine: number;
    synthetic?: boolean;
    insertAtLine?: number;
}

interface UseD2ElementParserResult {
    element: D2Element | null;
    blockInfo: BlockInfo | null;
}

export function useD2ElementParser(
    d2Code: string,
    selectedDiagramId: string | null,
    isTextSelection: boolean,
    diagramType?: string
): UseD2ElementParserResult {
    const [element, setElement] = useState<D2Element | null>(null);
    const [blockInfo, setBlockInfo] = useState<BlockInfo | null>(null);

    useEffect(() => {
        if (!selectedDiagramId || !d2Code) {
            setElement(null);
            setBlockInfo(null);
            return;
        }

        const rawSel = String(selectedDiagramId || '');

        // NOTE: Do not treat inner-edge selections as composite grandparent selections.
        // Example: business.(auth -> rules)[0]::Validate
        let selForExtract = selectedDiagramId;
        let adjustedForTextComposite = false;
        const isInnerEdgeForComposite = isTextSelection && rawSel.includes('(') && rawSel.includes('->');

        // For composite text selections (nodeId::Label), first try the exact node.
        // Only fall back to grandparent extraction when the direct node cannot be extracted.
        if (isTextSelection && rawSel.includes('::') && !isInnerEdgeForComposite) {
            const leftPart = rawSel.split('::')[0];
            if (leftPart.includes('.')) {
                const directExtract = extractHighlightedBlock(d2Code, leftPart, false);
                if (directExtract) {
                    selForExtract = leftPart;
                } else {
                    const parts = leftPart.split('.');
                    selForExtract = parts.slice(0, -1).join('.') || parts[0];
                    adjustedForTextComposite = true;
                }
            } else {
                selForExtract = leftPart;
            }
        }

        const extracted = extractHighlightedBlock(d2Code, selForExtract, adjustedForTextComposite ? false : isTextSelection);

        if (!extracted) {
            const syntheticResult = findSyntheticElement(d2Code, selectedDiagramId, diagramType);
            if (syntheticResult) {
                setElement(JSON.parse(JSON.stringify(syntheticResult.element)));
                setBlockInfo(syntheticResult.blockInfo);
                return;
            }

            setElement(null);
            setBlockInfo(null);
            return;
        }

        let preferParent = false;
        let rawSelectedForParse: string | undefined;

        // Skip parent override if already adjusted for text composite or if it's an inner edge selection.
        const isInnerEdge = rawSel.includes('(') && rawSel.includes('->');
        if (!adjustedForTextComposite && !isInnerEdge && (rawSel.includes('.') || rawSel.includes('::'))) {
            const parentId = rawSel.includes('::') ? rawSel.split('::')[0] : rawSel.split('.')[0];
            try {
                const parentExtract = extractHighlightedBlock(d2Code, parentId, false);
                if (parentExtract) {
                    const parentParsed = parseD2Element(d2Code, parentExtract.startLine, parentExtract.endLine, parentId, diagramType);
                    const isLayerParentNode = parentParsed
                        && parentParsed.type === 'node'
                        && Boolean((parentParsed.data as D2Node).isLayerNode);

                    // Prefer parent only for layer-node text selection behavior.
                    if (isLayerParentNode && isTextSelection) {
                        extracted.startLine = parentExtract.startLine;
                        extracted.endLine = parentExtract.endLine;
                        rawSelectedForParse = parentId;
                        preferParent = true;
                    }
                }
            } catch {
                // Ignore and continue
            }
        } else if (adjustedForTextComposite) {
            rawSelectedForParse = selForExtract;
            preferParent = true;
        }

        let finalExtract = extracted;

        if (!preferParent) {
            const clickedLabelExtract = findClickedLabelExtract(d2Code, rawSel, extracted);
            if (clickedLabelExtract) {
                finalExtract = clickedLabelExtract;
            }

            const occurrenceExtract = findOccurrenceExtract(d2Code, rawSel);
            if (occurrenceExtract) {
                finalExtract = occurrenceExtract;
            }
        }

        let idForParse = rawSelectedForParse || selectedDiagramId || '';
        // For non-edge composite selections like "nodeId::Node Label",
        // parse the node itself instead of treating it as a field.
        if (idForParse.includes('::')) {
            const leftPart = idForParse.split('::')[0];
            if (leftPart && !leftPart.includes('->') && !leftPart.includes('<-') && !leftPart.includes('--')) {
                idForParse = leftPart;
            }
        }
        const extractedCode = d2Code.split('\n').slice(finalExtract.startLine, finalExtract.endLine + 1).join('\n');
        if (diagramType === 'erd' && extractedCode.includes('shape: sql_table')) {
            idForParse = idForParse.split('::')[0];
        }

        const parsed = parseD2Element(
            d2Code,
            finalExtract.startLine,
            finalExtract.endLine,
            idForParse,
            diagramType
        );

        if (parsed) {
            const extractedIsEdge = /->|<-|<->|--/.test(extractedCode);
            const parsedIsNode = parsed.type === 'node';
            const isSyntheticNode = extractedIsEdge && parsedIsNode;

            if (isSyntheticNode && diagramType === 'sequence') {
                const lines = d2Code.split('\n');
                let insertAtLine = 0;
                for (let i = 0; i < lines.length; i++) {
                    const t = lines[i].trim();
                    if (t.startsWith('shape:')) {
                        insertAtLine = i + 1;
                        break;
                    }
                }
                setBlockInfo({ startLine: -1, endLine: -1, synthetic: true, insertAtLine });
            } else {
                setBlockInfo({ startLine: finalExtract.startLine, endLine: finalExtract.endLine });
            }

            const patched = JSON.parse(JSON.stringify(parsed));
            if (
                diagramType === 'sequence' &&
                patched.type === 'node' &&
                patched.data &&
                (!patched.data.shape || patched.data.shape === '')
            ) {
                patched.data.shape = 'rectangle';
            }
            setElement(patched);
        } else {
            setElement(null);
            setBlockInfo(null);
        }
    }, [d2Code, selectedDiagramId, isTextSelection, diagramType]);

    return { element, blockInfo };
}
