import { isNodeMatch, isEdgeMatch } from './matchers';

export const findParentBlock = (lines: string[], parentContext: string): { start: number; end: number } | null => {
    console.log('🔍 Searching for parent block:', parentContext);

    const parentIndex = lines.findIndex((line) => {
        const trimmed = line.trimStart();
        console.log('   Checking line:', trimmed.substring(0, 50));

        // For nested paths like "presentation.ui", match the full path
        if (parentContext.includes('.')) {
            const parts = parentContext.split('.');
            const lastPart = parts[parts.length - 1];

            if (trimmed.startsWith(lastPart + ':') ||
                trimmed.startsWith(lastPart + ' {') ||
                trimmed === lastPart + ' {') {
                console.log('   ✅ Found nested element match:', lastPart);
                return true;
            }
        }

        // Try exact node match first
        if (isNodeMatch(trimmed, parentContext)) {
            console.log('   ✅ Found exact match');
            return true;
        }

        // Also try case-insensitive match
        const lowerLine = trimmed.toLowerCase();
        const lowerParent = parentContext.toLowerCase();
        if (lowerLine.startsWith(lowerParent + ':') ||
            lowerLine.startsWith(lowerParent + ' {') ||
            lowerLine === lowerParent + ' {') {
            console.log('   ✅ Found case-insensitive match');
            return true;
        }

        return false;
    });

    if (parentIndex === -1) {
        console.log('⚠️ Parent block not found for:', parentContext);
        return null;
    }

    console.log('📦 Found parent block at line:', parentIndex, ':', lines[parentIndex].trim());

    // Find the closing brace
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
            console.log('📦 Parent block ends at line:', parentEndIndex);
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
            console.log('✅ Found text at line:', i, ':', trimmed.substring(0, 60));
            return i;
        }

        // Match in markdown content
        const cleanedLine = trimmed.replace(/[*_`#-]/g, '').trim();
        if (cleanedLine.includes(textToMatch)) {
            console.log('✅ Found text in markdown at line:', i, ':', trimmed.substring(0, 60));
            return i;
        }

        // Constraint abbreviation matching
        const abbreviations = constraintMap[lowerText];
        if (abbreviations) {
            for (const fullForm of abbreviations) {
                if (lowerLine.includes(fullForm)) {
                    console.log('✅ Found constraint match at line:', i, ':', trimmed);
                    console.log('   Matched abbreviation:', textToMatch, '->', fullForm);
                    return i;
                }
            }
        }

        // Partial case-insensitive match
        if (lowerLine.includes(lowerText)) {
            console.log('✅ Found partial match at line:', i, ':', trimmed);
            return i;
        }
    }

    console.log('⚠️ Text not found within range');
    return -1;
};

export const searchWithinParentContext = (
    lines: string[],
    textToMatch: string,
    parentContext: string
): number => {
    console.log('🔍 Searching for text:', textToMatch, 'within parent:', parentContext);

    // Check if parent context is an edge (contains ->, <-, or --)
    const isEdge = parentContext.includes('->') || parentContext.includes('<-') || parentContext.includes('--');

    if (isEdge) {
        console.log('   Parent is an EDGE, searching for edge line directly');
        // For edges, find the line that matches the edge and contains the text
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trimStart();

            // Check if this line is the edge we're looking for
            if (isEdgeMatch(trimmed, parentContext)) {
                console.log('   Found edge at line', i, ':', trimmed);
                // Now check if the text appears on this line or in the following block
                if (trimmed.includes(textToMatch)) {
                    console.log('✅ Text found on edge line itself');
                    return i;
                }

                // Check if there's a block after the edge (e.g., edge: "label" { ... })
                if (trimmed.includes('{')) {
                    // Block starts on same line, search within it
                    let blockEnd = i;
                    let braceCount = (trimmed.match(/{/g) || []).length - (trimmed.match(/}/g) || []).length;

                    while (braceCount > 0 && blockEnd < lines.length - 1) {
                        blockEnd++;
                        const nextLine = lines[blockEnd];
                        braceCount += (nextLine.match(/{/g) || []).length;
                        braceCount -= (nextLine.match(/}/g) || []).length;

                        if (nextLine.includes(textToMatch)) {
                            console.log('✅ Text found in edge block at line', blockEnd);
                            return blockEnd;
                        }
                    }
                }
            }
        }
        console.log('⚠️ Edge line not found or text not in edge');
        return -1;
    }

    // For non-edges, use the original block-based search
    const parentBlock = findParentBlock(lines, parentContext);

    if (!parentBlock) {
        console.log('   Searched in', lines.length, 'lines');
        console.log('   First 5 lines:', lines.slice(0, 5).map((l, i) => `${i}: ${l.trim()}`));
        return -1;
    }

    return searchTextInRange(lines, textToMatch, parentBlock.start, parentBlock.end);
};
