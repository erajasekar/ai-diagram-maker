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
            // Composite ID like 'User::userId' - usually a field; treat as single-line selection
            // But sometimes the right-hand side is the node label (e.g. 'presentation::Presentation Layer')
            // In that case we should treat it as the node itself (text selection of its label).
            const parent = parts[0];
            const rhs = parts[1];

            // Try to find the parent line. For dotted paths like 'business.account_ops',
            // first try exact match via findMatchingLineIndex, then try nested container search.
            let parentLine = findMatchingLineIndex(lines, parent);
            // Keep track of an actual declared id we discover (e.g., 'account_ops')
            // so we can later match the exact declaration line instead of the dotted path.
            let discoveredDeclaredId: string | null = null;

            // If we couldn't find the parent block and parent contains dots (nested path),
            // try to find it inside container hierarchy
            if (parentLine === -1 && parent.includes('.')) {
                const pathParts = parent.split('.');
                // Try to find the leaf node inside nested containers
                // e.g., for 'business.account_ops', look for 'account_ops:' inside 'business:' block
                let containerLine = -1;
                for (let ci = 0; ci < pathParts.length - 1; ci++) {
                    const containerName = pathParts[ci];
                    let foundContainer = -1;
                    const searchStart = containerLine === -1 ? 0 : containerLine + 1;
                    for (let i = searchStart; i < lines.length; i++) {
                        const line = lines[i].trim();
                        if (line.startsWith(`${containerName}:`) || line === `${containerName}: {`) {
                            foundContainer = i;
                            break;
                        }
                    }
                    if (foundContainer === -1) {
                        containerLine = -1;
                        break;
                    }
                    containerLine = foundContainer;
                }

                // Now look for the leaf inside the last container
                if (containerLine !== -1) {
                    const leafId = pathParts[pathParts.length - 1];
                    for (let i = containerLine + 1; i < lines.length; i++) {
                        const line = lines[i].trim();
                        if (line.startsWith('}')) break;
                        if (line.startsWith(`${leafId}:`) || line === `${leafId}: {`) {
                            parentLine = i;
                            discoveredDeclaredId = leafId;
                            console.log('🔄 Found nested node', leafId, 'at line', i, 'inside container at', containerLine);
                            break;
                        }
                    }
                }
            }

            // If still not found, try fallback: scan all declarations and compare label to RHS
            if (parentLine === -1) {
                const rhsSan = sanitizeForCompare(rhs);
                for (let i = 0; i < lines.length; i++) {
                    const candidate = lines[i].trim();
                    const declMatch = candidate.match(/^([\w.\-_]+):\s*(.+?)\s*(\{|$)/);
                    if (declMatch) {
                        const declaredLabel = declMatch[2].trim();
                        if (sanitizeForCompare(declaredLabel) === rhsSan) {
                            parentLine = i;
                            discoveredDeclaredId = declMatch[1];
                            console.log('🔄 Fallback: matched RHS to declaration label at line', i, 'id:', declMatch[1]);
                            break;
                        }
                    }
                }
            }

            if (parentLine !== -1) {
                const parentDecl = lines[parentLine].trim();

                // Special case: parent may be a container with an inner edge expression
                // e.g., parent === 'business.(account_ops -> rules)[0]'
                // In that case, try to find the corresponding edge line in the file
                // and return it directly as a single-line extraction.
                if (parent.includes('(') && parent.includes('->')) {
                    try {
                        const parContainer = parent.split('.')[0];
                        const innerMatch = parent.match(/\(([^)]+)\)/);
                        if (innerMatch) {
                            const inner = innerMatch[1];
                            const parts = inner.split('->').map(s => s.trim());
                            if (parts.length === 2) {
                                const src = parts[0];
                                const tgt = parts[1];
                                // Search lines for an edge that connects the two nodes inside the container
                                for (let li = 0; li < lines.length; li++) {
                                    const line = lines[li].trim();
                                    if (!(line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--'))) continue;
                                    const edgePart = line.split(':')[0].trim();
                                    const codeEdgeMatch = edgePart.match(/(.+?)\s*-[->]+\s*(.+)/);
                                    if (!codeEdgeMatch) continue;
                                    const codeSource = codeEdgeMatch[1].trim();
                                    const codeTarget = codeEdgeMatch[2].trim();
                                    // Check if codeSource/codeTarget end with the expected src/tgt (with or without container prefix)
                                    const srcMatches = codeSource === src || codeSource.endsWith('.' + src) || codeSource.endsWith(src);
                                    const tgtMatches = codeTarget === tgt || codeTarget.endsWith('.' + tgt) || codeTarget.endsWith(tgt);
                                    if (srcMatches && tgtMatches) {
                                        const startLine = li;
                                        const endLine = li;
                                        const code = lines.slice(startLine, endLine + 1).join('\n');
                                        console.log('✅ Extractor: Found edge-line for composite parent at line', li, ':', code);
                                        return {
                                            code,
                                            startLine,
                                            endLine
                                        };
                                    }
                                }
                            }
                        }
                    } catch (e) {
                        console.warn('⚠️ Extractor: error handling composite inner-edge', e);
                    }
                    // If we didn't return above, fall through and force single-line extraction below
                    adjustedIsTextSelection = true;
                    console.log('🔄 Composite ID with inner edge detected, forcing single-line extraction');
                }

                // If the parentDecl is an edge (contains -> or <-), the RHS of the
                // composite may be the edge label that appears after a colon.
                if (parent.includes('->') || parent.includes('<-') || parent.includes('--')) {
                    const colonIndex = parentDecl.indexOf(':');
                    if (colonIndex !== -1) {
                        const edgeLabel = normalizeWhitespace(parentDecl.slice(colonIndex + 1).replace(/\{.*$/, '').trim());
                        const rhsNormalized = normalizeWhitespace(rhs);
                        // Use sanitized comparison for edge labels (handles punctuation like slashes)
                        if (edgeLabel === rhsNormalized || sanitizeForCompare(edgeLabel) === sanitizeForCompare(rhs)) {
                            // RHS matches the edge label - treat as text selection of the edge
                            normalizedId = parent;
                            adjustedIsTextSelection = true;
                            console.log('🔄 Composite ID RHS matches edge label; treating as edge label selection for:', parent);
                        } else {
                            adjustedIsTextSelection = true;
                            console.log('🔄 Composite ID detected on edge, forcing single-line extraction');
                        }
                    } else {
                        adjustedIsTextSelection = true;
                        console.log('🔄 Composite ID detected on edge, forcing single-line extraction');
                    }
                } else {
                    // parentDecl might include a node label like: parentId: Label Name {
                    const declMatch = parentDecl.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
                    if (declMatch) {
                        const declaredLabel = normalizeWhitespace(declMatch[2].trim());
                        const rhsNormalized = normalizeWhitespace(rhs);
                        // Use both exact and sanitized comparison
                        if (declaredLabel === rhsNormalized || sanitizeForCompare(declaredLabel) === sanitizeForCompare(rhs)) {
                            // RHS matches the node label - treat as node text selection.
                            // Prefer using the discovered declared id (e.g. 'account_ops') if we found one,
                            // otherwise fall back to the parent path.
                            normalizedId = discoveredDeclaredId || parent;
                            adjustedIsTextSelection = true;
                            console.log('🔄 Composite ID RHS matches node label; treating as node label selection for:', normalizedId);
                        } else {
                            // Otherwise assume RHS is a field/child and force single-line extraction
                            adjustedIsTextSelection = true;
                            console.log('🔄 Composite ID detected, forcing single-line extraction');
                        }
                    } else {
                        adjustedIsTextSelection = true;
                        console.log('🔄 Composite ID detected, forcing single-line extraction');
                    }
                }
            } else {
                adjustedIsTextSelection = true;
                console.log('🔄 Composite ID detected, forcing single-line extraction');
            }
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
    // Detect and capture an occurrence index suffix like '[n]' (1-based)
    let occurrence: number | null = null;
    const occMatch = selectedDiagramId.match(/\[(\d+)\]$/);
    if (occMatch) {
        occurrence = parseInt(occMatch[1], 10);
    }

    // Clean up edge IDs with parentheses and array notation
    // e.g., '(users -> posts)[0]' becomes 'users -> posts'
    let cleanId = selectedDiagramId.replace(/\[\d+\]$/, '');
    if (cleanId.startsWith('(') && cleanId.includes(')')) {
        cleanId = cleanId.replace(/^\((.+?)\)$/, '$1');
        console.log('🔄 Cleaned edge ID from', selectedDiagramId, 'to', cleanId);
    }

    // Handle composite IDs (parent::field)
    if (cleanId.includes('::')) {
        const parts = cleanId.split('::');
        const parentId = parts[0];
        const fieldName = parts[1];

        // First find the parent block
        let parentLine = -1;
        const foundIndices: number[] = [];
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

    // Handle dotted IDs like 'parent.child' by attempting direct match first,
    // then falling back to parent->child lookup within a block.
    if (cleanId.includes('.')) {
        // Try direct node match for a dotted id (e.g., 'a.b:')
        // Add debug logging to help diagnose why some dotted IDs (e.g., 'business.rules') don't match
        const partsDbg = cleanId.split('.');
        const parentDbg = partsDbg.slice(0, -1).join('.');
        const childDbg = partsDbg[partsDbg.length - 1];
        console.log('🔍 Dotted-ID lookup:', { cleanId, parentDbg, childDbg });

        // Try direct node match for a dotted id (e.g., 'a.b:')
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith(`${cleanId}:`) || line === `${cleanId}: {`) {
                return i;
            }
        }

        const parts = cleanId.split('.');
        const parentId = parts.slice(0, -1).join('.');
        const childId = parts[parts.length - 1];

        // Find parent block
        let parentLine = -1;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith(`${parentId}:`) || line === `${parentId}: {`) {
                parentLine = i;
                break;
            }
        }

        // Helper: find block end using brace counting starting from a start line
        function findBlockEndForIndex(startIdx: number): number {
            let depth = 0;
            const startText = lines[startIdx] || '';
            for (const ch of startText) {
                if (ch === '{') depth++;
                if (ch === '}') depth--;
            }
            // If the start line doesn't open with a brace, assume one level
            if (depth === 0) depth = 1;

            for (let i = startIdx + 1; i < lines.length; i++) {
                const text = lines[i];
                for (const ch of text) {
                    if (ch === '{') depth++;
                    if (ch === '}') depth--;
                }
                if (depth <= 0) return i;
            }
            return lines.length - 1;
        }

        if (parentLine === -1) {
            console.log('🔍 Parent not found for dotted id, parentId:', parentId);
            console.log('🔎 Scanning up to first 200 lines for parent/child occurrences:');
            for (let i = 0; i < Math.min(lines.length, 200); i++) {
                const txt = lines[i];
                if (txt.includes(parentId) || txt.includes(childId)) {
                    console.log(`🔎 [${i}] ${txt.replace(/\t/g, '    ').substring(0, 300)}`);
                }
            }

            // As a last resort, try to find a direct child declaration anywhere
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                if (line.startsWith(`${childId}:`) || line === `${childId}: {`) {
                    console.log('🔍 Found direct child declaration for', childId, 'at line', i, ':', line.substring(0, 120));
                    return i;
                }
            }

            // Label-match fallback
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                const declMatch = line.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
                if (declMatch) {
                    const declaredLabel = normalizeWhitespace(declMatch[2].trim());
                    if (declaredLabel === normalizeWhitespace(childId)) {
                        console.log('🔍 Found label match for', childId, 'at line', i, ':', line.substring(0, 120));
                        return i;
                    }
                }
            }

            return -1;
        }

        // Determine parent block range then search within it for the child declaration
        const parentEnd = findBlockEndForIndex(parentLine);
        console.log('🔍 parentLine after scan:', parentLine, 'for parentId:', parentId, 'parentEnd:', parentEnd);

        for (let i = parentLine + 1; i <= parentEnd; i++) {
            const line = lines[i].trim();
            if (
                line.startsWith(`${childId}:`) ||
                line.startsWith(`+${childId}:`) ||
                line.startsWith(`-${childId}:`) ||
                line.startsWith(`#${childId}:`)
            ) {
                return i;
            }
        }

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

        const foundIndices: number[] = [];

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
                        console.log('✅ Candidate edge match at line:', i);
                        foundIndices.push(i);
                    }
                }
            }
        }
        if (foundIndices.length === 0) {
            console.warn('⚠️ Edge not found in code');
            return -1;
        }

        // If an occurrence was specified, use it (1-based). Otherwise return first match.
        if (occurrence !== null) {
            const idx = occurrence - 1;
            if (idx >= 0 && idx < foundIndices.length) {
                console.log('🔎 Selecting occurrence', occurrence, 'at line', foundIndices[idx]);
                return foundIndices[idx];
            }
            console.warn('⚠️ Occurrence', occurrence, 'out of range for matches (found', foundIndices.length, ')');
            // Fall back to first match if out of range
        }

        console.log('🔎 Selecting first matching edge at line', foundIndices[0]);
        return foundIndices[0];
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

/**
 * Sanitizes a label/id for loose comparison: lowercases, removes common punctuation
 * that may appear differently between renderer IDs and source labels (slashes,
 * quotes, parentheses), and collapses whitespace.
 */
function sanitizeForCompare(str: string): string {
    if (!str) return '';
    return normalizeWhitespace(
        str
            .toLowerCase()
            .replace(/[\"'`\\/\(\)\[\]\{\}:;,\.\*]/g, ' ')
            .replace(/[^\S\n]+/g, ' ')
    );
}
