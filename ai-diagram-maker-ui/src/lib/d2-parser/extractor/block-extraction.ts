import { findCompleteBlock, findSingleLine } from '../../code-highlighting';
import { findMatchingLineIndex } from './line-matching';
import { handleCompositeId } from './block-extraction-composite-handlers';

export interface ExtractedBlock {
    code: string;
    startLine: number;
    endLine: number;
}

export function extractHighlightedBlock(
    d2Code: string,
    selectedDiagramId: string,
    isTextSelection: boolean = false
): ExtractedBlock | null {
    const lines = d2Code.split('\n');
    let normalizedId = selectedDiagramId;
    let adjustedIsTextSelection = isTextSelection;

    // Handle composite IDs
    if (selectedDiagramId.includes('::')) {
        const result = handleCompositeId(lines, selectedDiagramId);
        if (result) {
            normalizedId = result.normalizedId;
            adjustedIsTextSelection = result.adjustedIsTextSelection;

            // Early return if we found an edge
            if (result.extractedBlock) {
                return result.extractedBlock;
            }
        }
    }

    const matchIndex = findMatchingLineIndex(lines, normalizedId);
    if (matchIndex === -1) {
        return null;
    }

    const { startLine, endLine } = adjustedIsTextSelection
        ? findSingleLine(matchIndex)
        : findCompleteBlock(lines, matchIndex);

    const code = lines.slice(startLine, endLine + 1).join('\n');

    return {
        code,
        startLine,
        endLine
    };
}
