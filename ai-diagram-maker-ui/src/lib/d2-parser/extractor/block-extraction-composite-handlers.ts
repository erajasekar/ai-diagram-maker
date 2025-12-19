/**
 * Composite ID handlers for block extraction
 * Handles special cases like parent::field, nested nodes, edges, etc.
 */

import { findCompleteBlock } from '../../code-highlighting';
import { findMatchingLineIndex } from './line-matching';
import { sanitizeForCompare, normalizeWhitespace } from './utilities';
import {
    isDuplicateCompositeId,
    isSqlTableBlock,
    isLayerNodeBlock,
    findFieldInBlock,
    isEdgeId,
    findLineByLabel
} from './block-extraction-helpers';
import type { ExtractedBlock } from './block-extraction';

// Regex patterns for block extraction
const INNER_EDGE_PATTERN_REGEX = /\(([^)]+)\)/;
const EDGE_ARROW_PATTERN_REGEX = /(.+?)\s*-[->]+\s*(.+)/;
const NODE_LABEL_PATTERN_REGEX = /^([\w.\-]+):\s*(.+?)\s*(\{|$)/;

/**
 * Handles composite IDs (parent::field)
 */
export function handleCompositeId(lines: string[], selectedDiagramId: string): {
    normalizedId: string;
    adjustedIsTextSelection: boolean;
    extractedBlock?: ExtractedBlock;
} | null {
    const parts = selectedDiagramId.split('::');

    if (parts[0] === parts[1]) {
        // Duplicate like 'users::users' - treat as clicking the node itself
        return {
            normalizedId: parts[0],
            adjustedIsTextSelection: false
        };
    }

    const parent = parts[0];
    const rhs = parts[1];

    // Check for inner edge patterns FIRST (e.g., 'business.(auth -> rules)[0]::Validate')
    // This must happen before finding parentLine to avoid incorrectly matching the container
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

    // Treat cases like 'Start::Start' (or minor whitespace/case variants) as clicking the node itself
    if (isDuplicateCompositeId(parent, rhs)) {
        return {
            normalizedId: parent,
            adjustedIsTextSelection: false
        };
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
        const result = findLineByLabel(lines, rhs);
        if (result) {
            parentLine = result.lineNumber;
            discoveredDeclaredId = result.declaredId;
        }
    }

    // Process discovered element if found
    if (parentLine !== -1) {
        const parentDecl = lines[parentLine].trim();

        // Handle edge labels (for top-level edges like 'a -> b::label text')
        if (isEdgeId(parent)) {
            const result = handleEdgeLabel(lines, parentLine, parentDecl, parent, rhs);
            return result;
        }

        // Handle node processing

        // Get the complete block range
        const { startLine: nodeStart, endLine: nodeEnd } = findCompleteBlock(lines, parentLine);
        const isSqlTable = isSqlTableBlock(lines, nodeStart, nodeEnd);
        const isLayerNode = isLayerNodeBlock(lines, nodeStart, nodeEnd);

        // For layer diagrams, ALWAYS extract the full parent block (don't extract individual nested children)
        if (isLayerNode) {
            const code = lines.slice(nodeStart, nodeEnd + 1).join('\n');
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

        // For composite IDs with field names in ER tables, try extract specific field first
        const fieldName = rhs;
        const fieldLine = findFieldInBlock(lines, nodeStart, nodeEnd, fieldName);
        if (fieldLine !== -1) {
            const code = lines.slice(fieldLine, fieldLine + 1).join('\n');
            return {
                normalizedId: `${parent}::${fieldName}`,
                adjustedIsTextSelection: true,
                extractedBlock: {
                    code,
                    startLine: fieldLine,
                    endLine: fieldLine
                }
            };
        }

        // For ER diagrams (sql_table), if no specific field matched, fall back to extracting the full parent block
        if (isSqlTable) {
            const code = lines.slice(nodeStart, nodeEnd + 1).join('\n');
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

        // Fallback to node label handling
        const labelResult = handleNodeLabel(parentDecl, parent, rhs, discoveredDeclaredId);
        return labelResult;
    }

    return null;
}

/**
 * Finds a nested node within container hierarchy
 */
export function findNestedNode(lines: string[], parent: string): {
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
export function handleInnerEdge(lines: string[], parent: string): ExtractedBlock | null {
    try {
        const innerMatch = parent.match(INNER_EDGE_PATTERN_REGEX);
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
                    const codeEdgeMatch = edgePart.match(EDGE_ARROW_PATTERN_REGEX);
                    if (!codeEdgeMatch) continue;

                    const codeSource = codeEdgeMatch[1].trim();
                    const codeTarget = codeEdgeMatch[2].trim();
                    const srcMatches = codeSource === src || codeSource.endsWith('.' + src) || codeSource.endsWith(src);
                    const tgtMatches = codeTarget === tgt || codeTarget.endsWith('.' + tgt) || codeTarget.endsWith(tgt);

                    if (srcMatches && tgtMatches) {
                        const { startLine, endLine } = findCompleteBlock(lines, li);
                        const code = lines.slice(startLine, endLine + 1).join('\n');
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
        // Ignore error
    }

    return null;
}

/**
 * Handles edge label matching
 */
export function handleEdgeLabel(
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
            const { endLine } = findCompleteBlock(lines, parentLine);
            const hasBlock = endLine > parentLine;
            return {
                normalizedId: parent,
                adjustedIsTextSelection: !hasBlock
            };
        }
    }

    // If declaration doesn't match RHS explicitly, still check if there's a block for this edge and prefer full block
    const { endLine: eLine } = findCompleteBlock(lines, parentLine);
    const foundBlock = eLine > parentLine;
    return {
        normalizedId: parent,
        adjustedIsTextSelection: !foundBlock
    };
}

/**
 * Handles node label matching
 */
export function handleNodeLabel(
    parentDecl: string,
    parent: string,
    rhs: string,
    discoveredDeclaredId: string | null
): {
    normalizedId: string;
    adjustedIsTextSelection: boolean;
} {
    const declMatch = parentDecl.match(NODE_LABEL_PATTERN_REGEX);
    if (declMatch) {
        const declaredLabel = normalizeWhitespace(declMatch[2].trim());
        const rhsNormalized = normalizeWhitespace(rhs);

        if (declaredLabel === rhsNormalized || sanitizeForCompare(declaredLabel) === sanitizeForCompare(rhs)) {
            const normalizedId = discoveredDeclaredId || parent;
            return {
                normalizedId,
                adjustedIsTextSelection: true
            };
        }
    }

    return {
        normalizedId: parent,
        adjustedIsTextSelection: true
    };
}
