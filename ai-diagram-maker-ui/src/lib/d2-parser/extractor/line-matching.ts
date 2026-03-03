
import { normalizeWhitespace } from './utilities';
import { OCCURRENCE_MARKER_REGEX, PARENTHESIZED_WRAP_REGEX, SEQUENCE_EDGE_REGEX, NODE_LABEL_PATTERN_REGEX } from '@/lib/d2-parser/parser/regex-constants';

export function findMatchingLineIndex(lines: string[], selectedDiagramId: string): number {
    let occurrence: number | null = null;
    const occMatch = selectedDiagramId.match(OCCURRENCE_MARKER_REGEX);
    if (occMatch) {
        occurrence = parseInt(occMatch[1], 10);
        // Support zero-based occurrence indices produced by some SVG selections
        if (occurrence === 0) {
            occurrence = 1;
        }
    }

    let cleanId = selectedDiagramId.replace(OCCURRENCE_MARKER_REGEX, '');
    if (cleanId.startsWith('(') && cleanId.includes(')')) {
        cleanId = cleanId.replace(PARENTHESIZED_WRAP_REGEX, '$1');
    }

    if (cleanId.includes('::')) {
        const fieldLine = findFieldLine(lines, cleanId);
        if (fieldLine >= 0) return fieldLine;
        // Fallback: "id::Label" when element is single-line (node or edge)
        const parentId = cleanId.split('::')[0];
        if (parentId.includes('->') || parentId.includes('<-') || parentId.includes('--')) {
            const normalizedEdgeId = parentId.replace(OCCURRENCE_MARKER_REGEX, '').trim();
            const edgeIdForMatch = normalizedEdgeId.startsWith('(') && normalizedEdgeId.includes(')')
                ? normalizedEdgeId.replace(PARENTHESIZED_WRAP_REGEX, '$1')
                : normalizedEdgeId;
            return findEdgeLine(lines, edgeIdForMatch, occurrence);
        }
        return findNodeLine(lines, parentId);
    }

    if (cleanId.includes('.')) {
        return findDottedIdLine(lines, cleanId);
    }

    if (cleanId.includes('->') || cleanId.includes('<-') || cleanId.includes('<->') || cleanId.includes('--')) {
        return findEdgeLine(lines, cleanId, occurrence);
    }

    return findNodeLine(lines, cleanId);
}

/**
 * Finds a field line within a parent block
 */
function findFieldLine(lines: string[], cleanId: string): number {
    const parts = cleanId.split('::');
    const parentId = parts[0];
    const fieldName = parts[1];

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

    for (let i = parentLine + 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('}')) {
            break;
        }
        if (
            line.startsWith(`${fieldName}:`) ||
            line.startsWith(`+${fieldName}:`) ||
            line.startsWith(`-${fieldName}:`) ||
            line.startsWith(`#${fieldName}:`)
        ) {
            return i;
        }
    }

    return -1;
}

/**
 * Finds a dotted ID line (e.g., 'parent.child')
 */
function findDottedIdLine(lines: string[], cleanId: string): number {
    // debug helpers removed: previously partsDbg/parentDbg/childDbg were unused

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${cleanId}:`) || line === `${cleanId}: {`) {
            return i;
        }
    }

    const parts = cleanId.split('.');
    const parentId = parts.slice(0, -1).join('.');
    const childId = parts[parts.length - 1];

    let parentLine = -1;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${parentId}:`) || line === `${parentId}: {`) {
            parentLine = i;
            break;
        }
    }

    if (parentLine === -1) {
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith(`${childId}:`) || line === `${childId}: {`) {
                return i;
            }
        }

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            const declMatch = line.match(NODE_LABEL_PATTERN_REGEX);
            if (declMatch) {
                const declaredLabel = normalizeWhitespace(declMatch[2].trim());
                if (declaredLabel === normalizeWhitespace(childId)) {
                    return i;
                }
            }
        }

        return -1;
    }

    const parentEnd = findBlockEndForIndex(lines, parentLine);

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
        // Minimal child declaration (id only, no label) — e.g. "child_1"
        if (line === childId || line.startsWith(`${childId} `) || line.startsWith(`${childId}{`)) {
            return i;
        }
    }

    return -1;
}

/**
 * Finds an edge line
 */
function findEdgeLine(lines: string[], cleanId: string, occurrence: number | null): number {
    // Match any of ->, <-, <->, or -- between node names
    const edgeMatch = cleanId.match(SEQUENCE_EDGE_REGEX);
    if (!edgeMatch) {
        return -1;
    }

    const sourceNode = edgeMatch[1].trim().split('.')[0];
    const targetNode = edgeMatch[2].trim().split('.')[0];

    const foundIndices: number[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--')) {
            const edgePart = line.split(':')[0].trim();

            const codeEdgeMatch = edgePart.match(SEQUENCE_EDGE_REGEX);
            if (codeEdgeMatch) {
                // Strip trailing " {", labels, etc. so "child_1 {" matches "child_1"
                const codeSource = codeEdgeMatch[1].trim().split('.')[0].split(/[\s{]/)[0];
                const codeTarget = codeEdgeMatch[2].trim().split('.')[0].split(/[\s{]/)[0];

                if (codeSource.toLowerCase() === sourceNode.toLowerCase() && codeTarget.toLowerCase() === targetNode.toLowerCase()) {
                    foundIndices.push(i);
                }
            }
        }
    }

    if (foundIndices.length === 0) {
        return -1;
    }

    if (occurrence !== null) {
        const idx = occurrence - 1;
        if (idx >= 0 && idx < foundIndices.length) {
            return foundIndices[idx];
        }
    }

    return foundIndices[0];
}

/**
 * Finds a regular node line
 */
function findNodeLine(lines: string[], cleanId: string): number {
    const normalizedNodeId = cleanId.replace(/\[(\d+)\]$/, '');

    // First, check for explicit node declarations (with colon or opening brace)
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${normalizedNodeId}:`) || line === `${normalizedNodeId}: {`) {
            return i;
        }
    }

    // Match minimal node declarations (id only, no label) — e.g. "child_1" or "  child_1"
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === normalizedNodeId || line.startsWith(`${normalizedNodeId} `) || line.startsWith(`${normalizedNodeId}{`)) {
            return i;
        }
    }

    // For sequence diagrams, if no explicit declaration found, look for the node in edges
    const isSequenceDiagram = lines.some(line => line.trim() === 'shape: sequence_diagram');
    if (isSequenceDiagram) {
        // Look for edges where this node appears as a sender
        const senderPatterns = [
            normalizedNodeId + ' ->',
            normalizedNodeId + ' -->',
            normalizedNodeId + ' --',
            normalizedNodeId + ' <-',
            normalizedNodeId + ' <--',
        ];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (senderPatterns.some(pattern => line.startsWith(pattern))) {
                return i;
            }
        }

        // Look for edges where this node appears as a target
        const targetPatterns = [
            '-> ' + normalizedNodeId,
            '--> ' + normalizedNodeId,
            '-- ' + normalizedNodeId,
            '<- ' + normalizedNodeId,
            '<-- ' + normalizedNodeId,
        ];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (targetPatterns.some(pattern => line.includes(pattern))) {
                return i;
            }
        }
    }

    return -1;
}

/**
 * Helper: find block end using brace counting starting from a start line
 */
function findBlockEndForIndex(lines: string[], startIdx: number): number {
    let depth = 0;
    const startText = lines[startIdx] || '';
    for (const ch of startText) {
        if (ch === '{') depth++;
        if (ch === '}') depth--;
    }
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
