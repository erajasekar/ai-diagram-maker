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
        if (process.env.NODE_ENV === 'development') {
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: extractHighlightedBlock ->', { selectedDiagramId, isTextSelection, extracted });
        }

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
        // If the selected id is a dotted id (parent.child) or a composite id (parent::child),
        // prefer extracting the parent block so the widget shows outer+inner properties
        // (for composite text clicks we want the parent node to be edited for class/uml diagrams).
        let preferParent = false;
        if (rawSel.includes('.') || rawSel.includes('::')) {
            const parentId = rawSel.includes('::') ? rawSel.split('::')[0] : rawSel.split('.')[0];
            try {
                const parentExtract = extractHighlightedBlock(d2Code, parentId, false);
                if (parentExtract) {
                    const parentParsed = parseD2Element(d2Code, parentExtract.startLine, parentExtract.endLine, parentId, diagramType);
                    // Prefer the parent when it's a node. For dotted layer ids only prefer when
                    // the parent is a layer node; for composite '::' text clicks prefer parent
                    // when the parent is a node (this makes clicking inner text open the parent node).
                    if (parentParsed && parentParsed.type === 'node' && (((parentParsed.data as any).isLayerNode) || rawSel.includes('::'))) {
                        // prefer parent extraction
                        if (process.env.NODE_ENV === 'development') {
                            // eslint-disable-next-line no-console
                            console.debug('PARSER_DEBUG: preferring parent extract for dotted id', { rawSel, parentId, parentExtract });
                        }
                        // replace extracted and selectedDiagramId for subsequent parsing
                        // @ts-ignore - we will set finalExtract later from this value
                        // but for now override extracted variable
                        // eslint-disable-next-line no-param-reassign
                        // @ts-ignore
                        // set a marker on extracted so later logic will use it
                        // We'll set a local variable to hold this selection
                        // (finalExtract will be set below from clickedLabelExtract/occurrenceExtract) 
                        // For simplicity, if parentParsed.isLayerNode, use parentExtract as finalExtract now
                        // so that parseD2Element will parse the parent block.
                        // eslint-disable-next-line no-param-reassign
                        // @ts-ignore
                        extracted.startLine = parentExtract.startLine;
                        // @ts-ignore
                        extracted.endLine = parentExtract.endLine;
                        // Also override selectedDiagramId variable for parse call below
                        // Note: we cannot reassign the function arg; store locally
                        // use a local override variable below when invoking parseD2Element
                        // We'll capture it via a new const
                        // (handled below by using rawSelectedForParse)
                        // Create a new variable to indicate we should parse parent
                        // eslint-disable-next-line prefer-const
                        var rawSelectedForParse = parentId; // intentionally var to be function-scoped
                        preferParent = true;
                    }
                }
            } catch (e) {
                // ignore and continue
            }
        }
        let finalExtract = extracted;

        let clickedLabelExtract = null;
        if (!preferParent) {
            clickedLabelExtract = findClickedLabelExtract(d2Code, rawSel, extracted);
            if (clickedLabelExtract) {
                finalExtract = clickedLabelExtract;
                if (process.env.NODE_ENV === 'development') {
                    // eslint-disable-next-line no-console
                    console.debug('PARSER_DEBUG: clickedLabelExtract ->', { clickedLabelExtract });
                }
            }

            const occurrenceExtract = findOccurrenceExtract(d2Code, rawSel);
            if (occurrenceExtract) {
                finalExtract = occurrenceExtract;
                if (process.env.NODE_ENV === 'development') {
                    // eslint-disable-next-line no-console
                    console.debug('PARSER_DEBUG: occurrenceExtract ->', { occurrenceExtract });
                }
            }
        }

        setBlockInfo({ startLine: finalExtract.startLine, endLine: finalExtract.endLine });
        if (process.env.NODE_ENV === 'development') {
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: finalExtract range ->', { startLine: finalExtract.startLine, endLine: finalExtract.endLine });
        }


        // --- ERD fix: If extracted block contains shape: sql_table, always parse as node ---
        let idForParse = typeof (globalThis as any).rawSelectedForParse !== 'undefined' ? (globalThis as any).rawSelectedForParse : (typeof rawSelectedForParse !== 'undefined' ? rawSelectedForParse : (selectedDiagramId || ''));
        let parseAsNode = false;
        const extractedCode = d2Code.split('\n').slice(finalExtract.startLine, finalExtract.endLine + 1).join('\n');
        if (diagramType === 'erd' && extractedCode.includes('shape: sql_table')) {
            // Use only the parent id for parsing
            idForParse = idForParse.split('::')[0];
            parseAsNode = true;
        }

        const parsed = parseD2Element(
            d2Code,
            finalExtract.startLine,
            finalExtract.endLine,
            idForParse,
            diagramType
        );

        if (parsed) {
            if (process.env.NODE_ENV === 'development') {
                // eslint-disable-next-line no-console
                console.debug('PARSER_DEBUG: parsed element ->', parsed);
            }
            // For sequence diagrams, always ensure shape: 'rectangle' is present for nodes
            let patched = JSON.parse(JSON.stringify(parsed));
            if (process.env.NODE_ENV === 'development') {
                // eslint-disable-next-line no-console
                console.debug('PARSER_DEBUG: patched (before adjustments) ->', patched);
            }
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
