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

        // If this was a text selection inside a composite id (parent::child), extract the grandparent container
        // For example, 'business.auth::Authentication' should extract 'business', not 'business.auth'
        // NOTE: Do NOT treat inner-edge selections (e.g., 'business.(auth -> rules)[0]::Validate') as composite-grandparent selections.
        let selForExtract = selectedDiagramId;
        let adjustedForTextComposite = false;
        const isInnerEdgeForComposite = isTextSelection && String(selectedDiagramId).includes('(') && String(selectedDiagramId).includes('->');
        if (isTextSelection && String(selectedDiagramId).includes('::') && !isInnerEdgeForComposite) {
            const leftPart = String(selectedDiagramId).split('::')[0];
            // If leftPart has dots (e.g., 'business.auth'), take the part before the last dot
            if (leftPart.includes('.')) {
                const parts = leftPart.split('.');
                selForExtract = parts.slice(0, -1).join('.') || parts[0];
                adjustedForTextComposite = true;
            } else {
                selForExtract = leftPart;
            }
        }

        // If we adjusted the selection for a text composite (grandparent), request full-block extraction
        const extracted = extractHighlightedBlock(d2Code, selForExtract, adjustedForTextComposite ? false : isTextSelection);


        if (!extracted) {
            const syntheticResult = findSyntheticElement(d2Code, selectedDiagramId, diagramType);
            if (syntheticResult) {
                // Deep clone to avoid reference issues
                setElement(JSON.parse(JSON.stringify(syntheticResult.element)));
                setBlockInfo(syntheticResult.blockInfo);
                return;
            }

            setElement(null);
            setBlockInfo(null);
            return;
        }

        const rawSel = String(selectedDiagramId || '');
        let preferParent = false;
        let rawSelectedForParse: string | undefined;
        // Skip parent override if we already adjusted for text composite (to prevent re-extracting child)
        // Also skip for inner edges (e.g., 'business.(auth -> rules)[0]::Validate')
        const isInnerEdge = rawSel.includes('(') && rawSel.includes('->');
        if (!adjustedForTextComposite && !isInnerEdge && (rawSel.includes('.') || rawSel.includes('::'))) {
            const parentId = rawSel.includes('::') ? rawSel.split('::')[0] : rawSel.split('.')[0];
            try {
                const parentExtract = extractHighlightedBlock(d2Code, parentId, false);
                if (parentExtract) {
                    const parentParsed = parseD2Element(d2Code, parentExtract.startLine, parentExtract.endLine, parentId, diagramType);

                    if (parentParsed && parentParsed.type === 'node' && (((parentParsed.data as D2Node).isLayerNode) || rawSel.includes('::'))) {
                        // prefer parent extraction - override extracted range
                        extracted.startLine = parentExtract.startLine;
                        extracted.endLine = parentExtract.endLine;
                        rawSelectedForParse = parentId;
                        preferParent = true;
                    }
                }
            } catch {
                // ignore and continue
            }
        } else if (adjustedForTextComposite) {
            // Use the adjusted selection for parsing
            rawSelectedForParse = selForExtract;
            preferParent = true;
        }
        let finalExtract = extracted;

        let clickedLabelExtract = null;
        if (!preferParent) {
            clickedLabelExtract = findClickedLabelExtract(d2Code, rawSel, extracted);
            if (clickedLabelExtract) {
                finalExtract = clickedLabelExtract;
            }

            const occurrenceExtract = findOccurrenceExtract(d2Code, rawSel);
            if (occurrenceExtract) {
                finalExtract = occurrenceExtract;
            }
        }

        // --- ERD fix: If extracted block contains shape: sql_table, always parse as node ---
        let idForParse = rawSelectedForParse || selectedDiagramId || '';
        const extractedCode = d2Code.split('\n').slice(finalExtract.startLine, finalExtract.endLine + 1).join('\n');
        if (diagramType === 'erd' && extractedCode.includes('shape: sql_table')) {
            // Use only the parent id for parsing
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
            // Detect if we extracted an edge line but parseD2Element returned a node.
            // This indicates parseNode created a synthetic node (node only appears in edges).
            // In this case, mark blockInfo as synthetic and compute insertAtLine.
            const extractedIsEdge = /->|<-|<->|--/.test(extractedCode);
            const parsedIsNode = parsed.type === 'node';
            const isSyntheticNode = extractedIsEdge && parsedIsNode;

            if (isSyntheticNode && diagramType === 'sequence') {
                // Compute insertion point after title/shape
                const lines = d2Code.split('\n');
                let insertAtLine = 0;
                for (let i = 0; i < lines.length; i++) {
                    const t = lines[i].trim();
                    if (t.startsWith('shape:')) {
                        insertAtLine = i + 1;
                        break;
                    }
                }
                console.log('🔧 Detected synthetic node creation, setting blockInfo.synthetic=true, insertAtLine=', insertAtLine);
                setBlockInfo({ startLine: -1, endLine: -1, synthetic: true, insertAtLine });
            } else {
                setBlockInfo({ startLine: finalExtract.startLine, endLine: finalExtract.endLine });
            }

            // For sequence diagrams, always ensure shape: 'rectangle' is present for nodes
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
