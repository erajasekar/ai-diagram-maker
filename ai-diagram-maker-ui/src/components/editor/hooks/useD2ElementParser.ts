import { useEffect, useState } from 'react';
import { parseD2Element } from '@/lib/d2-parser/parser';
import { extractHighlightedBlock } from '@/lib/d2-parser/extractor';
import type { D2Element } from '@/lib/d2-parser/types';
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

        const extracted = extractHighlightedBlock(d2Code, selectedDiagramId, isTextSelection);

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
        let finalExtract = extracted;

        const clickedLabelExtract = findClickedLabelExtract(d2Code, rawSel, extracted);
        if (clickedLabelExtract) {
            finalExtract = clickedLabelExtract;
        }

        const occurrenceExtract = findOccurrenceExtract(d2Code, rawSel);
        if (occurrenceExtract) {
            finalExtract = occurrenceExtract;
        }

        setBlockInfo({ startLine: finalExtract.startLine, endLine: finalExtract.endLine });

        const parsed = parseD2Element(
            d2Code,
            finalExtract.startLine,
            finalExtract.endLine,
            selectedDiagramId || '',
            diagramType
        );

        if (parsed) {
            // For sequence diagrams, always ensure shape: 'rectangle' is present for nodes
            let patched = JSON.parse(JSON.stringify(parsed));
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
    }, [d2Code, selectedDiagramId, isTextSelection]);

    return { element, blockInfo };
}
