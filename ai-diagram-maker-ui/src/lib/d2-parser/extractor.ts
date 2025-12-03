/**
 * D2 Code Extractor - Gets highlighted code block from full D2 code
 */

import { findCompleteBlock, findSingleLine } from '../code-highlighting';

export interface ExtractedBlock {
    code: string;
    startLine: number;
    endLine: number;
}

/**
 * Extracts the highlighted D2 code block for a selected element
 */
export function extractHighlightedBlock(
    d2Code: string,
    selectedDiagramId: string,
    isTextSelection: boolean = false
): ExtractedBlock | null {
    const lines = d2Code.split('\n');

    // Normalize duplicate IDs like 'users::users' to just 'users'
    let normalizedId = selectedDiagramId;
    let adjustedIsTextSelection = isTextSelection;

    if (selectedDiagramId.includes('::')) {
        const parts = selectedDiagramId.split('::');
        if (parts[0] === parts[1]) {
            // Duplicate like 'users::users' - treat as clicking the node itself
            normalizedId = parts[0];
            adjustedIsTextSelection = false;
            console.log('🔄 Normalized duplicate ID to:', normalizedId);
        } else {
            // Composite ID like 'User::userId' - always extract single line for the field
            adjustedIsTextSelection = true;
            console.log('🔄 Composite ID detected, forcing single-line extraction');
        }
    }

    console.log('🔍 Extractor: Looking for ID:', normalizedId, 'isText:', adjustedIsTextSelection);

    // Find the matching line using existing highlighting logic
    const matchIndex = findMatchingLineIndex(lines, normalizedId);
    if (matchIndex === -1) {
        console.warn('⚠️ Extractor: No match found for:', normalizedId);
        return null;
    }

    console.log('✅ Extractor: Found match at line:', matchIndex);

    // Get the range based on selection type
    const { startLine, endLine } = adjustedIsTextSelection
        ? findSingleLine(matchIndex)
        : findCompleteBlock(lines, matchIndex);

    const code = lines.slice(startLine, endLine + 1).join('\n');

    console.log('✅ Extractor: Extracted lines', startLine, '-', endLine, ':', code);

    return {
        code,
        startLine,
        endLine
    };
}

/**
 * Finds the line index matching the selected diagram ID
 * This is a simplified version - uses basic pattern matching
 */
function findMatchingLineIndex(lines: string[], selectedDiagramId: string): number {
    // Clean up edge IDs with parentheses and array notation
    // e.g., '(users -> posts)[0]' becomes 'users -> posts'
    let cleanId = selectedDiagramId;
    if (cleanId.startsWith('(') && cleanId.includes(')')) {
        cleanId = cleanId.replace(/^\((.+?)\)(\[\d+\])?$/, '$1');
        console.log('🔄 Cleaned edge ID from', selectedDiagramId, 'to', cleanId);
    }

    // Handle composite IDs (parent::field)
    if (cleanId.includes('::')) {
        const parts = cleanId.split('::');
        const parentId = parts[0];
        const fieldName = parts[1];

        // First find the parent block
        let parentLine = -1;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith(`${parentId}:`) || line === `${parentId}: {`) {
                parentLine = i;
                break;
            }
        }

        if (parentLine === -1) {
            return -1;
        }

        // Then find the field within the parent block
        // Fields can be: fieldName:, +fieldName:, -fieldName:, #fieldName:
        console.log('🔍 Searching for field:', fieldName, 'in parent:', parentId);
        for (let i = parentLine + 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('}')) {
                break;
            }
            // Match field with or without visibility prefix (+, -, #)
            if (
                line.startsWith(`${fieldName}:`) ||
                line.startsWith(`+${fieldName}:`) ||
                line.startsWith(`-${fieldName}:`) ||
                line.startsWith(`#${fieldName}:`)
            ) {
                console.log('✅ Found field at line:', i);
                return i;
            }
        }

        console.warn('⚠️ Field not found:', fieldName);
        return -1;
    }

    // Handle edges (contain ->, <-, <->, or --)
    if (cleanId.includes('->') || cleanId.includes('<-') || cleanId.includes('<->') || cleanId.includes('--')) {
        console.log('🔍 Extractor: Searching for edge:', cleanId);

        // Extract base node names from search ID (e.g., "users -> posts")
        const edgeMatch = cleanId.match(/(.+?)\s*-[->]+\s*(.+)/);
        if (!edgeMatch) {
            console.warn('⚠️ Invalid edge format:', cleanId);
            return -1;
        }

        const sourceNode = edgeMatch[1].trim().split('.')[0]; // Get base node name (before .)
        const targetNode = edgeMatch[2].trim().split('.')[0];

        console.log('🔍 Searching for edge from:', sourceNode, 'to:', targetNode);

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // Check if line contains the edge pattern
            if (line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--')) {
                // Extract the edge part before any label or style block
                const edgePart = line.split(':')[0].trim();

                // Extract base node names from code edge (e.g., "users.id -> posts.user_id")
                const codeEdgeMatch = edgePart.match(/(.+?)\s*-[->]+\s*(.+)/);
                if (codeEdgeMatch) {
                    const codeSource = codeEdgeMatch[1].trim().split('.')[0];
                    const codeTarget = codeEdgeMatch[2].trim().split('.')[0];

                    console.log('🔍 Comparing code edge:', codeSource, '->', codeTarget, 'with search:', sourceNode, '->', targetNode);

                    // Match if base node names match
                    if (codeSource === sourceNode && codeTarget === targetNode) {
                        console.log('✅ Found edge at line:', i);
                        return i;
                    }
                }
            }
        }
        console.warn('⚠️ Edge not found in code');
        return -1;
    }

    // Handle regular nodes
    const normalizedNodeId = cleanId.replace(/\[(\d+)\]$/, '');
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        // Match node declarations
        if (line.startsWith(`${normalizedNodeId}:`) || line === `${normalizedNodeId}: {`) {
            return i;
        }
    }

    return -1;
}

/**
 * Normalizes whitespace in a string for comparison
 */
function normalizeWhitespace(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
}
