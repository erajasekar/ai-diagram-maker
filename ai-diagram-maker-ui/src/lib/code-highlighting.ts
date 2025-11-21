/**
 * Utilities for D2 code highlighting and element selection in the code editor
 * Used by CodeEditor to highlight corresponding code when a diagram element is selected
 */

/**
 * Line height in pixels (based on line-height: 1.5 * 14.4px)
 */
const LINE_HEIGHT = 21.6;

/**
 * Normalize a diagram element ID for matching with D2 code
 */
export const normalizeElementId = (id: string): string => {
    let normalized = id
        .replace(/^node-/, '')
        .replace(/^edge-/, '')
        .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

    // If ID has parentheses like "(Decision -> End)", extract the content
    const parenMatch = normalized.match(/^\((.+)\)$/);
    if (parenMatch) {
        normalized = parenMatch[1];
    }

    return normalized;
};

/**
 * Check if a line matches a node pattern
 */
export const isNodeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    return (
        trimmedLine.startsWith(normalizedId + ' ') ||
        trimmedLine.startsWith(normalizedId + ':') ||
        trimmedLine.startsWith(normalizedId + ' {') ||
        trimmedLine.startsWith(normalizedId + '.') ||
        trimmedLine === normalizedId + ' {' ||
        trimmedLine === normalizedId + ':'
    );
};

/**
 * Check if a line matches an edge/connection pattern
 */
export const isEdgeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    return (
        trimmedLine.includes(normalizedId) ||
        trimmedLine.startsWith(normalizedId + ':') ||
        // Also try without spaces around arrows
        trimmedLine.includes(normalizedId.replace(/ -> /g, '->').replace(/ <- /g, '<-').replace(/ -- /g, '--'))
    );
};

/**
 * Check if a line matches a label pattern (text in quotes)
 */
export const isLabelMatch = (trimmedLine: string, normalizedId: string): boolean => {
    if (normalizedId.length <= 2) return false;

    return (
        trimmedLine.includes('"' + normalizedId + '"') ||
        trimmedLine.includes("'" + normalizedId + "'") ||
        trimmedLine.includes(': "' + normalizedId) ||
        trimmedLine.includes(': \"' + normalizedId)
    );
};

/**
 * Find the line index that matches the normalized ID
 */
export const findMatchingLine = (lines: string[], normalizedId: string): number => {
    return lines.findIndex((line) => {
        const trimmed = line.trimStart();
        return isNodeMatch(trimmed, normalizedId) ||
            isEdgeMatch(trimmed, normalizedId) ||
            isLabelMatch(trimmed, normalizedId);
    });
};

/**
 * Find a line using fuzzy matching (case-insensitive substring search)
 */
export const findFuzzyMatch = (lines: string[], normalizedId: string): number => {
    return lines.findIndex((line) => {
        const lower = line.toLowerCase();
        const idLower = normalizedId.toLowerCase();
        return lower.includes(idLower) ||
            lower.includes('"' + idLower + '"') ||
            lower.includes("'" + idLower + "'");
    });
};

/**
 * Find just the single line (no block expansion)
 */
export const findSingleLine = (
    startIndex: number
): { startLine: number; endLine: number } => {
    return { startLine: startIndex, endLine: startIndex };
};

/**
 * Find the complete block (including opening { and closing })
 */
export const findCompleteBlock = (
    lines: string[],
    startIndex: number
): { startLine: number; endLine: number } => {
    let startLine = startIndex;
    let endLine = startIndex;

    // Check if the current line or next line has an opening brace
    const currentTrimmed = lines[startIndex].trimStart();
    const hasOpenBrace = currentTrimmed.includes('{');

    if (hasOpenBrace) {
        // Find the matching closing brace
        let braceCount = 0;
        let foundOpenBrace = false;

        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i];

            // Count braces in this line
            for (const char of line) {
                if (char === '{') {
                    braceCount++;
                    foundOpenBrace = true;
                } else if (char === '}') {
                    braceCount--;
                }
            }

            endLine = i;

            // When braceCount returns to 0 after finding an opening brace, we've found the closing brace
            if (foundOpenBrace && braceCount === 0) {
                break;
            }
        }
    } else {
        // No braces, just select the single line
        endLine = startIndex;
    }

    return { startLine, endLine };
};

/**
 * Calculate character position for a given line number
 */
export const calculateCharacterPosition = (
    lines: string[],
    lineNumber: number
): number => {
    let position = 0;
    for (let i = 0; i < lineNumber; i++) {
        position += lines[i].length + 1; // +1 for newline
    }
    return position;
};

/**
 * Calculate character range for a block of lines
 */
export const calculateBlockRange = (
    lines: string[],
    startLine: number,
    endLine: number
): { start: number; end: number } => {
    const start = calculateCharacterPosition(lines, startLine);
    let end = start;

    for (let i = startLine; i <= endLine; i++) {
        end += lines[i].length + (i < endLine ? 1 : 0); // +1 for newline except last line
    }

    return { start, end };
};

/**
 * Calculate scroll position to center a line in the viewport
 */
export const calculateScrollPosition = (
    lineNumber: number,
    viewportHeight: number
): number => {
    return Math.max(0, lineNumber * LINE_HEIGHT - viewportHeight / 2);
};

/**
 * Select and scroll to a range in a textarea
 */
export const selectAndScrollToRange = (
    textarea: HTMLTextAreaElement,
    start: number,
    end: number,
    lineNumber: number
): void => {
    setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start, end);

        const targetScroll = calculateScrollPosition(lineNumber, textarea.clientHeight);
        textarea.scrollTop = targetScroll;
    }, 100);
};
