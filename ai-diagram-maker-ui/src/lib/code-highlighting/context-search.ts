

import { isEdgeMatch } from './edge-matching';
import { isEdgeContext } from './pattern-matching';
import { findParentBlock, searchTextInRange } from './block-search';

export const searchInEdgeBlock = (
    lines: string[],
    textToMatch: string,
    parentContext: string
): number => {
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();

        if (isEdgeMatch(trimmed, parentContext)) {
            // Check if text is on the edge line itself
            if (trimmed.includes(textToMatch)) {
                return i;
            }

            // Check if there's a block after the edge
            if (trimmed.includes('{')) {
                let blockEnd = i;
                let braceCount = (trimmed.match(/{/g) || []).length - (trimmed.match(/}/g) || []).length;

                while (braceCount > 0 && blockEnd < lines.length - 1) {
                    blockEnd++;
                    const nextLine = lines[blockEnd];
                    braceCount += (nextLine.match(/{/g) || []).length;
                    braceCount -= (nextLine.match(/}/g) || []).length;

                    if (nextLine.includes(textToMatch)) {
                        return blockEnd;
                    }
                }
            }
        }
    }
    return -1;
};

/**
 * Search for text within parent context block
 */
export const searchWithinParentContext = (
    lines: string[],
    textToMatch: string,
    parentContext: string
): number => {
    if (isEdgeContext(parentContext)) {
        return searchInEdgeBlock(lines, textToMatch, parentContext);
    }

    // For non-edges, use block-based search
    const parentBlock = findParentBlock(lines, parentContext);
    if (!parentBlock) {
        return -1;
    }

    return searchTextInRange(lines, textToMatch, parentBlock.start, parentBlock.end);
};

/**
 * Search within parent block using fuzzy matching
 */
export const searchFuzzyInParentBlock = (
    lines: string[],
    parentIndex: number,
    textToMatch: string
): number => {
    let braceCount = 0;
    let inBlock = false;

    for (let i = parentIndex; i < lines.length; i++) {
        const line = lines[i];

        // Count braces
        for (const char of line) {
            if (char === '{') {
                braceCount++;
                inBlock = true;
            } else if (char === '}') {
                braceCount--;
            }
        }

        if (line.toLowerCase().includes(textToMatch.toLowerCase())) {
            return i;
        }

        if (inBlock && braceCount === 0) break;
    }
    return -1;
};
