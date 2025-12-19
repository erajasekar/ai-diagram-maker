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
    console.log('📦 extractHighlightedBlock called:', { selectedDiagramId, isTextSelection });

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
                console.log('✅ Composite ID resulted in extracted block');
                return result.extractedBlock;
            }
        }
    }

    const matchIndex = findMatchingLineIndex(lines, normalizedId);
    console.log('🔎 Match index found:', matchIndex, 'for ID:', normalizedId);

    if (matchIndex === -1) {
        console.log('❌ No match found');
        return null;
    }

    // If the matched line actually contains a brace-delimited block, prefer extracting
    // the complete block even when the original click was a text selection. This
    // ensures that edits replace the entire declaration (including style lines)
    // instead of only the single opening line which would drop existing styles.
    if (adjustedIsTextSelection) {
        try {
            const blockRange = findCompleteBlock(lines, matchIndex);
            if (blockRange && blockRange.endLine > matchIndex) {
                adjustedIsTextSelection = false;
            }
        } catch (e) {
            // ignore and fall back to original behavior
        }
    }

    const { startLine, endLine } = adjustedIsTextSelection
        ? findSingleLine(matchIndex)
        : findCompleteBlock(lines, matchIndex);

    const code = lines.slice(startLine, endLine + 1).join('\n');
    console.log('📝 Extracted code:', { startLine, endLine, code: code.substring(0, 100) });

    return {
        code,
        startLine,
        endLine
    };
}
