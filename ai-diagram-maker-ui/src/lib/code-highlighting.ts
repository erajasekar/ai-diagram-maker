/**
 * Utilities for D2 code highlighting and element selection in the code editor
 * Used by CodeEditor to highlight corresponding code when a diagram element is selected
 */

import { EDITOR_CONFIG } from './editor-config';

/**
 * Extract parent context from diagram element ID
 * E.g., "User" from a selection that happened inside User box
 * Or "presentation.ui" from nested structures
 */
export const extractParentContext = (id: string): string | null => {
    // If ID contains common parent patterns, extract them
    const normalized = normalizeElementId(id);

    console.log('🔍 extractParentContext - input:', id, 'normalized:', normalized);

    // Handle nested paths (e.g., "presentation.ui" or "business.auth")
    if (normalized.includes('.')) {
        console.log('   Found nested path:', normalized);
        return normalized;
    }

    // Check if this looks like a parent container ID
    // (single word, capitalized, or lowercase plural)
    if (/^[A-Z][a-z]+$/.test(normalized) || /^[a-z]+s?$/.test(normalized)) {
        console.log('   Found simple parent:', normalized);
        return normalized;
    }

    console.log('   No parent context extracted');
    return null;
};/**
 * Normalize a diagram element ID for matching with D2 code
 */
export const normalizeElementId = (id: string): string => {
    console.log('🔧 Normalizing ID:', id);

    let normalized = id
        .replace(/^node-/, '')
        .replace(/^edge-/, '')
        .replace(/\[\d+\]$/, ''); // Remove array notation like [0], [1]

    // Handle nested edge IDs like business.(auth -> rules)
    const nestedEdgeMatch = normalized.match(/^(\w+)\.\(([^)]+)\)$/);
    if (nestedEdgeMatch) {
        const parent = nestedEdgeMatch[1];
        const edge = nestedEdgeMatch[2]; // e.g., auth -> rules
        const edgeParts = edge.split(/\s*->\s*/);
        if (edgeParts.length === 2) {
            normalized = `${parent}.${edgeParts[0]} -> ${parent}.${edgeParts[1]}`;
            console.log('   Normalized nested edge:', normalized);
        }
    } else {
        // If ID has parentheses like "(Decision -> End)", extract the content
        const parenMatch = normalized.match(/^\((.+)\)$/);
        if (parenMatch) {
            normalized = parenMatch[1];
            console.log('   Extracted from parentheses:', normalized);
        }
    }

    console.log('   Normalized result:', normalized);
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
 * Handles formats like:
 * - User -> Post
 * - users.id -> posts.user_id (matches "users -> posts")
 * - User -> Post: "label"
 * Checks exact direction first, then reverse as fallback
 * IMPORTANT: Node names must be adjacent to the arrow, not just anywhere in the line
 */
export const isEdgeMatch = (trimmedLine: string, normalizedId: string): boolean => {
    // Extract the main node names from the normalized ID (e.g., "users -> posts")
    const arrowMatch = normalizedId.match(/([\w.]+)\s*->\s*([\w.]+)/);

    if (arrowMatch) {
        const [, fromNode, toNode] = arrowMatch;
        console.log('🔍 Edge matching - Looking for:', fromNode, '->', toNode);

        // For sequence diagrams and other cases, we need to match the ACTUAL edge connection
        // Not just that both node names appear somewhere in the line
        // Pattern: fromNode -> toNode OR fromNode --> toNode OR fromNode -- toNode

        // Create regex patterns to match the exact edge structure
        // Allow for different arrow types and optional whitespace
        // For partial matching (e.g., "users" should match "users.id"), use looser patterns
        const edgePatterns = [
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*->\\s*${toNode}[\\.\\w]*\\b`, 'i'),   // users.id -> posts.user_id
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*-->\\s*${toNode}[\\.\\w]*\\b`, 'i'),  // users.id --> posts.user_id
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*--\\s*${toNode}[\\.\\w]*\\b`, 'i'),   // users.id -- posts.user_id
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<-\\s*${toNode}[\\.\\w]*\\b`, 'i'),   // users.id <- posts.user_id
            new RegExp(`\\b${fromNode}[\\.\\w]*\\s*<--\\s*${toNode}[\\.\\w]*\\b`, 'i'),  // users.id <-- posts.user_id
        ];

        // Check if any pattern matches
        const hasExactMatch = edgePatterns.some(pattern => pattern.test(trimmedLine));

        if (hasExactMatch) {
            console.log('✅ Edge match found! (exact direction:', fromNode, '->', toNode, ')');
            return true;
        }

        // Check reverse direction patterns
        const reversePatterns = [
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*->\\s*${fromNode}[\\.\\w]*\\b`, 'i'),   // posts.user_id -> users.id
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*-->\\s*${fromNode}[\\.\\w]*\\b`, 'i'),  // posts.user_id --> users.id
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*--\\s*${fromNode}[\\.\\w]*\\b`, 'i'),   // posts.user_id -- users.id
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*<-\\s*${fromNode}[\\.\\w]*\\b`, 'i'),   // posts.user_id <- users.id
            new RegExp(`\\b${toNode}[\\.\\w]*\\s*<--\\s*${fromNode}[\\.\\w]*\\b`, 'i'),  // posts.user_id <-- users.id
        ];

        const hasReverseMatch = reversePatterns.some(pattern => pattern.test(trimmedLine));

        if (hasReverseMatch) {
            console.log('⚠️ Edge match found but REVERSED (', toNode, '->', fromNode, 'instead of', fromNode, '->', toNode, ')');
            // Return false for reversed matches to prefer exact matches
            return false;
        }
    }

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
 * Find the parent block's start and end indices
 */
const findParentBlock = (lines: string[], parentContext: string): { start: number; end: number } | null => {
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

/**
 * Search for text within a specific line range
 */
const searchTextInRange = (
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

/**
 * Search for text within parent context block
 */
const searchWithinParentContext = (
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


/**
 * Find the line index that matches the normalized ID
 * If parentContext is provided and textToMatch is given, it will search for the text within that parent's block
 * occurrenceIndex is used for sequence diagrams with array notation like (Alice -> Bob)[1]
 */
export const findMatchingLine = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null,
    occurrenceIndex: number = 0
): number => {
    console.log('🔎 findMatchingLine called with:', { normalizedId, textToMatch, parentContext, occurrenceIndex });

    // If we have both parent context and text to match, search within parent block
    if (parentContext && textToMatch) {
        const result = searchWithinParentContext(lines, textToMatch, parentContext);
        if (result !== -1) return result;
    }

    // Fall back to standard search
    console.log('🔍 Standard search for:', normalizedId);

    // Check if this is a sequence diagram
    const isSequenceDiagram = lines.some(line => line.trim() === 'shape: sequence_diagram');
    console.log('   Is sequence diagram:', isSequenceDiagram);

    const isEdge = normalizedId.includes('->') || normalizedId.includes('<-') || normalizedId.includes('--');

    // In sequence diagrams, participants don't have definitions
    // Instead, highlight the first message sent by the participant (sender)
    if (isSequenceDiagram && !isEdge) {
        console.log('   ⚠️ Sequence diagram participant clicked - highlight first message sent by participant');
        // Look for the first line where the sender is the participant
        const senderPatterns = [
            normalizedId + ' ->',
            normalizedId + ' -->',
            normalizedId + ' --',
        ];
        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trimStart();
            if (senderPatterns.some(pattern => trimmed.startsWith(pattern))) {
                console.log('✅ Found first message sent by participant at line:', trimmed);
                return i;
            }
        }
        // If not found, fallback to fuzzy match (old behavior)
        return -1;
    }

    if (normalizedId.includes('.') && !isEdge) {
        const parts = normalizedId.split('.');
        const lastPart = parts[parts.length - 1];
        console.log('   Searching for nested element:', lastPart);

        // First try to find the node definition (e.g., "ui: User Interface {")
        const nodeDefIndex = lines.findIndex((line) => {
            const trimmed = line.trimStart();
            // Look for "ui:" not followed by an arrow (to avoid matching edges)
            if ((trimmed.startsWith(lastPart + ':') || trimmed.startsWith(lastPart + ' {')) &&
                !trimmed.includes('->') && !trimmed.includes('<-') && !trimmed.includes('--')) {
                console.log('✅ Found node definition at line:', trimmed);
                return true;
            }
            return false;
        });

        if (nodeDefIndex !== -1) {
            return nodeDefIndex;
        }
    }

    // Standard search for all patterns
    // Priority: 1) Node definitions 2) Edges 3) Labels
    // For sequence diagrams with array notation like (Alice -> Bob)[1],
    // we need to find the Nth occurrence based on occurrenceIndex

    // First pass: Look for node definitions only
    let matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const nodeMatch = isNodeMatch(trimmed, normalizedId);

        if (nodeMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Node match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found node match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    // Second pass: Look for edges
    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const edgeMatch = isEdgeMatch(trimmed, normalizedId);

        if (edgeMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Edge match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found edge match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    // Third pass: Look for labels (fallback)
    matchCount = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trimStart();
        const labelMatch = isLabelMatch(trimmed, normalizedId);

        if (labelMatch) {
            if (matchCount === occurrenceIndex) {
                console.log(`✅ Label match found at line (occurrence ${occurrenceIndex}):`, trimmed);
                return i;
            }
            matchCount++;
            console.log(`   Found label match ${matchCount - 1}, continuing to find occurrence ${occurrenceIndex}...`);
        }
    }

    console.log('❌ No match found in standard search');
    return -1;
};

/**
 * Find a line using fuzzy matching (case-insensitive substring search)
 * If parentContext is provided, search within that parent's block first
 */
export const findFuzzyMatch = (
    lines: string[],
    normalizedId: string,
    textToMatch?: string | null,
    parentContext?: string | null
): number => {
    // If we have parent context and text, try within parent block first
    if (parentContext && textToMatch) {
        const parentIndex = lines.findIndex((line) => {
            const lower = line.toLowerCase();
            const contextLower = parentContext.toLowerCase();
            return lower.includes(contextLower + ':') || lower.includes(contextLower + ' {');
        });

        if (parentIndex !== -1) {
            // Find closing brace
            let braceCount = 0;
            let inBlock = false;

            for (let i = parentIndex; i < lines.length; i++) {
                const line = lines[i];
                for (const char of line) {
                    if (char === '{') { braceCount++; inBlock = true; }
                    else if (char === '}') braceCount--;
                }

                // Check if line contains text
                if (line.toLowerCase().includes(textToMatch.toLowerCase())) {
                    return i;
                }

                if (inBlock && braceCount === 0) break;
            }
        }
    }

    // Standard fuzzy search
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
    const startLine = startIndex;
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
    return Math.max(0, lineNumber * EDITOR_CONFIG.LINE_HEIGHT - viewportHeight / 2);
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
