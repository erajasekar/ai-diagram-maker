import { findCompleteBlock, findSingleLine } from '../../code-highlighting';
import { findMatchingLineIndex } from './line-matching';
import { normalizeWhitespace, sanitizeForCompare } from './utilities';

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
    let normalizedId = selectedDiagramId;
    let adjustedIsTextSelection = isTextSelection;

    // Handle composite IDs
    if (selectedDiagramId.includes('::')) {
        const result = handleCompositeId(lines, selectedDiagramId);
        if (result) {
            normalizedId = result.normalizedId;
            adjustedIsTextSelection = result.adjustedIsTextSelection;

            // Early return if we found an edge
            if (result.extractedBlock) {
                return result.extractedBlock;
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

/**
 * Handles composite IDs (parent::field)
 */
function handleCompositeId(lines: string[], selectedDiagramId: string): {
    normalizedId: string;
    adjustedIsTextSelection: boolean;
    extractedBlock?: ExtractedBlock;
} | null {
    const parts = selectedDiagramId.split('::');

    if (parts[0] === parts[1]) {
        // Duplicate like 'users::users' - treat as clicking the node itself
        console.log('🔄 Normalized duplicate ID to:', parts[0]);
        return {
            normalizedId: parts[0],
            adjustedIsTextSelection: false
        };
    }

    const parent = parts[0];
    const rhs = parts[1];

    // Treat cases like 'Start::Start' (or minor whitespace/case variants) as clicking the node itself
    try {
        if (sanitizeForCompare(parent) === sanitizeForCompare(rhs)) {
            console.log('🔄 Normalized duplicate-like composite ID to parent:', parent, rhs);
            return {
                normalizedId: parent,
                adjustedIsTextSelection: false
            };
        }
    } catch (e) {
        // ignore compare errors
    }

    let parentLine = findMatchingLineIndex(lines, parent);
    let discoveredDeclaredId: string | null = null;

    // Handle nested dotted paths
    if (parentLine === -1 && parent.includes('.')) {
        const result = findNestedNode(lines, parent);
        if (result) {
            parentLine = result.parentLine;
            discoveredDeclaredId = result.discoveredDeclaredId;
        }
    }

    // Fallback: match RHS to label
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

        // Handle inner edge expressions
        if (parent.includes('(') && parent.includes('->')) {
            const edgeResult = handleInnerEdge(lines, parent);
            if (edgeResult) {
                return {
                    normalizedId: parent,
                    adjustedIsTextSelection: true,
                    extractedBlock: edgeResult
                };
            }
        }

        // Handle edge labels
        if (parent.includes('->') || parent.includes('<-') || parent.includes('--')) {
            return handleEdgeLabel(lines, parentLine, parentDecl, parent, rhs);
        }

        // Handle node labels or specific parent::field selections
        // If RHS looks like a field (parent::field), try to find the specific field line
        if (selectedDiagramId.includes('::')) {
            const fieldName = rhs;
            // Find the full node block around parentLine
            const { startLine: nodeStart, endLine: nodeEnd } = findCompleteBlock(lines, parentLine);

            // Check if this is a sql_table (ER diagram)
            let isSqlTable = false;
            for (let li = nodeStart; li <= nodeEnd; li++) {
                const trimmed = lines[li].trim();
                if (trimmed.includes('shape:') && trimmed.includes('sql_table')) {
                    isSqlTable = true;
                    break;
                }
            }

            // For ER diagrams (sql_table), ALWAYS extract the full parent block
            if (isSqlTable) {
                const code = lines.slice(nodeStart, nodeEnd + 1).join('\n');
                console.log('🔍 Extractor: ER diagram detected - extracting full parent node for', parent);
                return {
                    normalizedId: parent,
                    adjustedIsTextSelection: false,
                    extractedBlock: {
                        code,
                        startLine: nodeStart,
                        endLine: nodeEnd
                    }
                };
            }

            // For non-ER diagrams, extract specific field
            for (let li = nodeStart; li <= nodeEnd; li++) {
                const trimmed = lines[li].trim();
                // match field lines like 'id: int {..}' or '+id: int'
                const fieldMatch = trimmed.match(/^([+\-#])?([\w-]+)(\(\))?:\s*/);
                if (fieldMatch) {
                    const candidate = fieldMatch[2];
                    if (sanitizeForCompare(candidate) === sanitizeForCompare(fieldName)) {
                        const code = lines.slice(li, li + 1).join('\n');
                        console.log('🔍 Extractor: Found inner field', candidate, 'at line', li);
                        return {
                            normalizedId: `${parent}::${candidate}`,
                            adjustedIsTextSelection: true,
                            extractedBlock: {
                                code,
                                startLine: li,
                                endLine: li
                            }
                        };
                    }
                }
            }
        }

        // Handle node labels
        return handleNodeLabel(parentDecl, parent, rhs, discoveredDeclaredId);
    }

    return {
        normalizedId: selectedDiagramId,
        adjustedIsTextSelection: true
    };
}

/**
 * Finds a nested node within container hierarchy
 */
function findNestedNode(lines: string[], parent: string): {
    parentLine: number;
    discoveredDeclaredId: string;
} | null {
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
            return null;
        }
        containerLine = foundContainer;
    }

    if (containerLine !== -1) {
        const leafId = pathParts[pathParts.length - 1];
        for (let i = containerLine + 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('}')) break;
            if (line.startsWith(`${leafId}:`) || line === `${leafId}: {`) {
                console.log('🔄 Found nested node', leafId, 'at line', i, 'inside container at', containerLine);
                return {
                    parentLine: i,
                    discoveredDeclaredId: leafId
                };
            }
        }
    }

    return null;
}

/**
 * Handles inner edge expressions in composite IDs
 */
function handleInnerEdge(lines: string[], parent: string): ExtractedBlock | null {
    try {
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
                        const { startLine, endLine } = findCompleteBlock(lines, li);
                        const code = lines.slice(startLine, endLine + 1).join('\n');
                        console.log('✅ Extractor: Found edge-line for composite parent at line', li, 'block:', startLine, '-', endLine);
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

    console.log('🔄 Composite ID with inner edge detected, forcing single-line extraction');
    return null;
}

/**
 * Handles edge label matching
 */
function handleEdgeLabel(
    lines: string[],
    parentLine: number,
    parentDecl: string,
    parent: string,
    rhs: string
): {
    normalizedId: string;
    adjustedIsTextSelection: boolean;
} {
    const colonIndex = parentDecl.indexOf(':');
    if (colonIndex !== -1) {
        const edgeLabel = normalizeWhitespace(parentDecl.slice(colonIndex + 1).replace(/\{.*$/, '').trim());
        const rhsNormalized = normalizeWhitespace(rhs);

        if (edgeLabel === rhsNormalized || sanitizeForCompare(edgeLabel) === sanitizeForCompare(rhs)) {
            // If the edge declaration contains a brace-delimited block, prefer extracting the complete block
            const { startLine, endLine } = findCompleteBlock(lines, parentLine);
            const hasBlock = endLine > parentLine;
            console.log('🔄 Composite ID RHS matches edge label; treating as edge label selection for:', parent, 'hasBlock:', hasBlock);
            return {
                normalizedId: parent,
                adjustedIsTextSelection: !hasBlock
            };
        }
    }

    // If declaration doesn't match RHS explicitly, still check if there's a block for this edge and prefer full block
    const { startLine: sLine, endLine: eLine } = findCompleteBlock(lines, parentLine);
    const foundBlock = eLine > parentLine;
    console.log('🔄 Composite ID detected on edge, forcing single-line extraction? foundBlock:', foundBlock);
    return {
        normalizedId: parent,
        adjustedIsTextSelection: !foundBlock
    };
}

/**
 * Handles node label matching
 */
function handleNodeLabel(
    parentDecl: string,
    parent: string,
    rhs: string,
    discoveredDeclaredId: string | null
): {
    normalizedId: string;
    adjustedIsTextSelection: boolean;
} {
    const declMatch = parentDecl.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
    if (declMatch) {
        const declaredLabel = normalizeWhitespace(declMatch[2].trim());
        const rhsNormalized = normalizeWhitespace(rhs);

        if (declaredLabel === rhsNormalized || sanitizeForCompare(declaredLabel) === sanitizeForCompare(rhs)) {
            const normalizedId = discoveredDeclaredId || parent;
            console.log('🔄 Composite ID RHS matches node label; treating as node label selection for:', normalizedId);
            return {
                normalizedId,
                adjustedIsTextSelection: true
            };
        }
    }

    console.log('🔄 Composite ID detected, forcing single-line extraction');
    return {
        normalizedId: parent,
        adjustedIsTextSelection: true
    };
}
