import { isNodeMatch, isLabelMatch, isSequenceDiagram } from './pattern-matching';
import { isEdgeMatch } from './edge-matching';
import { searchWithinParentContext } from './context-search';


export const findNestedElement = (lines: string[], normalizedId: string): number => {
    const parts = normalizedId.split('.');
    const lastPart = parts[parts.length - 1];

    return lines.findIndex((line) => {
        const trimmed = line.trimStart();
        // Look for definition not followed by an arrow
        return (trimmed.startsWith(lastPart + ':') || trimmed.startsWith(lastPart + ' {')) &&
            !trimmed.includes('->') && !trimmed.includes('<-') && !trimmed.includes('--');
    });
};

export const findOccurrence = (
    lines: string[],
    normalizedId: string,
    occurrenceIndex: number
): number => {
    let matchCount = 0;

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trimStart();
        const isMatch = isNodeMatch(trimmed, normalizedId) ||
            isEdgeMatch(trimmed, normalizedId) ||
            isLabelMatch(trimmed, normalizedId);

        if (isMatch) {
            if (matchCount === occurrenceIndex) {
                return i;
            }
            matchCount++;
        }
    }
    return -1;
};
export const findMatchingLine = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null,
    occurrenceIndex: number = 0
): number => {
    // Search within parent context first
    if (parentContext && textToMatch) {
        const result = searchWithinParentContext(lines, textToMatch, parentContext);
        if (result !== -1) return result;
    }

    const isEdge = normalizedId.includes('->') || normalizedId.includes('<-') || normalizedId.includes('--');

    // Sequence diagram participants don't have definitions
    if (isSequenceDiagram(lines) && !isEdge) {
        return -1;
    }

    // Handle nested elements (e.g., "presentation.ui")
    if (normalizedId.includes('.') && !isEdge) {
        const result = findNestedElement(lines, normalizedId);
        if (result !== -1) return result;
    }

    // Standard occurrence-based search
    return findOccurrence(lines, normalizedId, occurrenceIndex);
};


export const findFuzzyMatch = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null
): number => {
    if (parentContext && textToMatch) {
        const parentIndex = lines.findIndex((line) => {
            const lower = line.toLowerCase();
            const contextLower = parentContext.toLowerCase();
            return lower.includes(contextLower + ':') || lower.includes(contextLower + ' {');
        });

        if (parentIndex !== -1) {
            const result = searchFuzzyInParentBlock(lines, parentIndex, textToMatch);
            if (result !== -1) return result;
        }
    }

    const idLower = normalizedId.toLowerCase();
    return lines.findIndex((line) => {
        const lower = line.toLowerCase();
        return lower.includes(idLower) ||
            lower.includes('"' + idLower + '"') ||
            lower.includes("'" + idLower + "'");
    });
};

import { searchFuzzyInParentBlock } from './context-search';
