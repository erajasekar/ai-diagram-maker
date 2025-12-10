
import { findCompleteBlock, findSingleLine } from '../code-highlighting';

export interface ExtractedBlock {
    code: string;
    startLine: number;
    endLine: number;
}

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
            const parent = parts[0];
            const rhs = parts[1];

            let parentLine = findMatchingLineIndex(lines, parent);
            let discoveredDeclaredId: string | null = null;

            if (parentLine === -1 && parent.includes('.')) {
                const pathParts = parent.split('.');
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
                                for (let li = 0; li < lines.length; li++) {
                                    const line = lines[li].trim();
                                    if (!(line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--'))) continue;
                                    const edgePart = line.split(':')[0].trim();
                                    const codeEdgeMatch = edgePart.match(/(.+?)\s*-[->]+\s*(.+)/);
                                    if (!codeEdgeMatch) continue;
                                    const codeSource = codeEdgeMatch[1].trim();
                                    const codeTarget = codeEdgeMatch[2].trim();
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
                    adjustedIsTextSelection = true;
                    console.log('🔄 Composite ID with inner edge detected, forcing single-line extraction');
                }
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
                    const declMatch = parentDecl.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
                    if (declMatch) {
                        const declaredLabel = normalizeWhitespace(declMatch[2].trim());
                        const rhsNormalized = normalizeWhitespace(rhs);
                        if (declaredLabel === rhsNormalized || sanitizeForCompare(declaredLabel) === sanitizeForCompare(rhs)) {

                            normalizedId = discoveredDeclaredId || parent;
                            adjustedIsTextSelection = true;
                            console.log('🔄 Composite ID RHS matches node label; treating as node label selection for:', normalizedId);
                        } else {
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

    const matchIndex = findMatchingLineIndex(lines, normalizedId);
    if (matchIndex === -1) {
        console.warn('⚠️ Extractor: No match found for:', normalizedId);
        return null;
    }

    console.log('✅ Extractor: Found match at line:', matchIndex);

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


function findMatchingLineIndex(lines: string[], selectedDiagramId: string): number {
    let occurrence: number | null = null;
    const occMatch = selectedDiagramId.match(/\[(\d+)\]$/);
    if (occMatch) {
        occurrence = parseInt(occMatch[1], 10);
    }

    let cleanId = selectedDiagramId.replace(/\[\d+\]$/, '');
    if (cleanId.startsWith('(') && cleanId.includes(')')) {
        cleanId = cleanId.replace(/^\((.+?)\)$/, '$1');
        console.log('🔄 Cleaned edge ID from', selectedDiagramId, 'to', cleanId);
    }

    if (cleanId.includes('::')) {
        const parts = cleanId.split('::');
        const parentId = parts[0];
        const fieldName = parts[1];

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
    if (cleanId.includes('.')) {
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

        function findBlockEndForIndex(startIdx: number): number {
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

    if (cleanId.includes('->') || cleanId.includes('<-') || cleanId.includes('<->') || cleanId.includes('--')) {
        console.log('🔍 Extractor: Searching for edge:', cleanId);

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

            if (line.includes('->') || line.includes('<-') || line.includes('<->') || line.includes('--')) {
                const edgePart = line.split(':')[0].trim();

                const codeEdgeMatch = edgePart.match(/(.+?)\s*-[->]+\s*(.+)/);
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

    const normalizedNodeId = cleanId.replace(/\[(\d+)\]$/, '');
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${normalizedNodeId}:`) || line === `${normalizedNodeId}: {`) {
            return i;
        }
    }

    return -1;
}

function normalizeWhitespace(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
}


function sanitizeForCompare(str: string): string {
    if (!str) return '';
    return normalizeWhitespace(
        str
            .toLowerCase()
            .replace(/[\"'`\\/\(\)\[\]\{\}:;,\.\*]/g, ' ')
            .replace(/[^\S\n]+/g, ' ')
    );
}
