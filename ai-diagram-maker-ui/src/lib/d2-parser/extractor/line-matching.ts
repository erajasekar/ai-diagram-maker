
import { normalizeWhitespace, sanitizeForCompare } from './utilities';

export function findMatchingLineIndex(lines: string[], selectedDiagramId: string): number {
    let occurrence: number | null = null;
    const occMatch = selectedDiagramId.match(/\[(\d+)\]$/);
    if (occMatch) {
        occurrence = parseInt(occMatch[1], 10);
        // Support zero-based occurrence indices produced by some SVG selections
        if (occurrence === 0) {
            occurrence = 1;
            console.log('🔄 Normalized zero-based occurrence to 1 for selected id');
        }
    }

    let cleanId = selectedDiagramId.replace(/\[\d+\]$/, '');
    if (cleanId.startsWith('(') && cleanId.includes(')')) {
        cleanId = cleanId.replace(/^\((.+?)\)$/, '$1');
        console.log('🔄 Cleaned edge ID from', selectedDiagramId, 'to', cleanId);
    }

    if (cleanId.includes('::')) {
        return findFieldLine(lines, cleanId);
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

    console.log('🔍 Searching for field:', fieldName, 'in parent:', parentId);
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
            console.log('✅ Found field at line:', i);
            return i;
        }
    }

    console.warn('⚠️ Field not found:', fieldName);
    return -1;
}

/**
 * Finds a dotted ID line (e.g., 'parent.child')
 */
function findDottedIdLine(lines: string[], cleanId: string): number {
    const partsDbg = cleanId.split('.');
    const parentDbg = partsDbg.slice(0, -1).join('.');
    const childDbg = partsDbg[partsDbg.length - 1];
    console.log('🔍 Dotted-ID lookup:', { cleanId, parentDbg, childDbg });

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
        console.log('🔍 Parent not found for dotted id, parentId:', parentId);
        console.log('🔎 Scanning up to first 200 lines for parent/child occurrences:');
        for (let i = 0; i < Math.min(lines.length, 200); i++) {
            const txt = lines[i];
            if (txt.includes(parentId) || txt.includes(childId)) {
                console.log(`🔎 [${i}] ${txt.replace(/\t/g, '    ').substring(0, 300)}`);
            }
        }

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith(`${childId}:`) || line === `${childId}: {`) {
                console.log('🔍 Found direct child declaration for', childId, 'at line', i, ':', line.substring(0, 120));
                return i;
            }
        }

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

    const parentEnd = findBlockEndForIndex(lines, parentLine);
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

/**
 * Finds an edge line
 */
function findEdgeLine(lines: string[], cleanId: string, occurrence: number | null): number {
    console.log('🔍 Extractor: Searching for edge:', cleanId);

    // Match any of ->, <-, <->, or -- between node names
    const edgeMatch = cleanId.match(/(.+?)\s*(?:<->|->|<-|--)\s*(.+)/);
    if (!edgeMatch) {
        console.warn('⚠️ Invalid edge format:', cleanId);
        return -1;
    }

    const sourceNode = edgeMatch[1].trim().split('.')[0];
    const targetNode = edgeMatch[2].trim().split('.')[0];

    console.log('🔍 Searching for edge from:', sourceNode, 'to:', targetNode);

    const foundIndices: number[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--')) {
            const edgePart = line.split(':')[0].trim();

            const codeEdgeMatch = edgePart.match(/(.+?)\s*(?:<->|->|<-|--)\s*(.+)/);
            if (codeEdgeMatch) {
                const codeSource = codeEdgeMatch[1].trim().split('.')[0];
                const codeTarget = codeEdgeMatch[2].trim().split('.')[0];

                console.log('🔍 Comparing code edge:', codeSource, '->', codeTarget, 'with search:', sourceNode, '->', targetNode);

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

    if (occurrence !== null) {
        const idx = occurrence - 1;
        if (idx >= 0 && idx < foundIndices.length) {
            console.log('🔎 Selecting occurrence', occurrence, 'at line', foundIndices[idx]);
            return foundIndices[idx];
        }
        console.warn('⚠️ Occurrence', occurrence, 'out of range for matches (found', foundIndices.length, ')');
    }

    console.log('🔎 Selecting first matching edge at line', foundIndices[0]);
    return foundIndices[0];
}

/**
 * Finds a regular node line
 */
function findNodeLine(lines: string[], cleanId: string): number {
    const normalizedNodeId = cleanId.replace(/\[(\d+)\]$/, '');
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${normalizedNodeId}:`) || line === `${normalizedNodeId}: {`) {
            return i;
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
