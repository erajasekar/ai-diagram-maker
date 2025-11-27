import { isNodeMatch, isEdgeMatch } from './matchers';

export const findParentBlock = (lines: string[], parentContext: string): { start: number; end: number } | null => {

    const parentIndex = lines.findIndex((line) => {
        const trimmed = line.trimStart();

        if (parentContext.includes('.')) {
            const parts = parentContext.split('.');
            const lastPart = parts[parts.length - 1];

            if (trimmed.startsWith(lastPart + ':') ||
                trimmed.startsWith(lastPart + ' {') ||
                trimmed === lastPart + ' {') {
                return true;
            }
        }

        if (isNodeMatch(trimmed, parentContext)) {
            return true;
        }

        // Also try case-insensitive match
        const lowerLine = trimmed.toLowerCase();
        const lowerParent = parentContext.toLowerCase();
        if (lowerLine.startsWith(lowerParent + ':') ||
            lowerLine.startsWith(lowerParent + ' {') ||
            lowerLine === lowerParent + ' {') {
            return true;
        }

        return false;
    });

    if (parentIndex === -1) {
        return null;
    }

    let braceCount = 0;
    let inParentBlock = false;
    let parentEndIndex = parentIndex;

    for (let i = parentIndex; i < lines.length; i++) {
        const line = lines[i];
        for (const char of line) {
            if (char === '{') {
                braceCount++;
                inParentBlock = true;
            } else if (char === '}') {
                braceCount--;
            }
        }

        if (inParentBlock && braceCount === 0) {
            parentEndIndex = i;
            break;
        }
    }

    return { start: parentIndex, end: parentEndIndex };
};

export const searchTextInRange = (
    lines: string[],
    textToMatch: string,
    startLine: number,
    endLine: number
): number => {
    const constraintMap: Record<string, string[]> = {
        'pk': ['primary_key', 'primary key'],
        'fk': ['foreign_key', 'foreign key'],
        'unq': ['unique'],
        'nn': ['not null', 'not_null'],
        'chk': ['check'],
        'def': ['default']
    };

    const lowerText = textToMatch.toLowerCase();

    for (let i = startLine; i <= endLine; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const lowerLine = trimmed.toLowerCase();

        // Direct match
        if (trimmed.includes(textToMatch)) {
            return i;
        }

        const cleanedLine = trimmed.replace(/[*_`#-]/g, '').trim();
        if (cleanedLine.includes(textToMatch)) {
            return i;
        }

        const abbreviations = constraintMap[lowerText];
        if (abbreviations) {
            for (const fullForm of abbreviations) {
                if (lowerLine.includes(fullForm)) {
                    return i;
                }
            }
        }

        if (lowerLine.includes(lowerText)) {
            return i;
        }
    }
    return -1;
};

export const searchWithinParentContext = (
    lines: string[],
    textToMatch: string,
    parentContext: string
): number => {
    const isEdge = parentContext.includes('->') || parentContext.includes('<-') || parentContext.includes('--');

    if (isEdge) {
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trimStart();

            if (isEdgeMatch(trimmed, parentContext)) {
                if (trimmed.includes(textToMatch)) {
                    return i;
                }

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
    }

    const parentBlock = findParentBlock(lines, parentContext);

    if (!parentBlock) {
        return -1;
    }

    return searchTextInRange(lines, textToMatch, parentBlock.start, parentBlock.end);
};
