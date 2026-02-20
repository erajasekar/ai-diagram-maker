/**
 * D2 node extraction utilities for icon enrichment
 */

import type { NodeInfo } from '@/types/icons';
import {
    EDGE_ARROW_TYPES_REGEX,
    EDGE_NODE_EXTRACTION_REGEX,
    NODE_BLOCK_REGEX,
    ICON_PROPERTY_REGEX,
    NODE_BLOCK_WITH_LABEL_REGEX,
    buildNodeBlockPattern,
    buildNodeIdExtractionPattern,
    EDGE_VALIDATION_REGEX,
    HAS_EDGE_ARROW_REGEX
} from '@/lib/d2-parser/parser/regex-constants';

/**
 * Extract leaf node name from compound D2 path
 * e.g., "vpc.gce_instance.application" -> "application"
 */
function extractLeafNodeName(nodeId: string): string {
    if (nodeId.includes('.')) {
        const parts = nodeId.split('.');
        return parts[parts.length - 1];
    }
    return nodeId;
}

/**
 * Extract nodes from D2 code for icon enrichment
 * Only returns innermost/leaf nodes (nodes that don't contain other nodes)
 */
export function extractNodesForEnrichment(d2Code: string): NodeInfo[] {
    const allNodes: Array<NodeInfo & { blockEnd: number }> = [];
    const lines = d2Code.split('\n');
    let insideBlock = 0;
    let insideMarkdown = false;

    // First pass: Extract all nodes with their block ranges
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();

        // Skip empty lines and comments
        if (!trimmedLine || trimmedLine.startsWith('#')) {
            continue;
        }

        // Track markdown blocks
        if (trimmedLine.includes('|md') || trimmedLine === '|') {
            insideMarkdown = !insideMarkdown;
            continue;
        }

        // Skip content inside markdown blocks
        if (insideMarkdown) {
            continue;
        }

        // Track block depth
        const openBraces = (line.match(/{/g) || []).length;
        const closeBraces = (line.match(/}/g) || []).length;

        // If line ends with opening brace, it's a block definition
        if (trimmedLine.endsWith('{')) {
            insideBlock += 1;

            // Skip edge blocks (connections with labels) - they should not be treated as nodes
            if (EDGE_ARROW_TYPES_REGEX.test(trimmedLine)) {
                continue;
            }

            // Extract node ID and label from block definition using regex constant
            // Pattern: nodeId: Label Text {
            const match = trimmedLine.match(NODE_BLOCK_WITH_LABEL_REGEX);
            if (match) {
                const nodeId = match[1].trim();
                const labelText = match[2]?.trim();
                const leafNode = extractLeafNodeName(nodeId);

                // Skip special constructs
                if (isSpecialConstruct(leafNode)) {
                    continue;
                }

                // Use actual label for icon search if available, otherwise use node ID
                const searchLabel = labelText || leafNode;

                // Find the block end
                let braceCount = 1;
                let blockEnd = i;
                for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                    const blockLine = lines[j];
                    braceCount += (blockLine.match(/{/g) || []).length;
                    braceCount -= (blockLine.match(/}/g) || []).length;
                    if (braceCount === 0) {
                        blockEnd = j;
                        break;
                    }
                }

                allNodes.push({
                    id: leafNode,
                    label: searchLabel,
                    range: { start: i, end: blockEnd },
                    blockEnd
                });
            }
            continue;
        }

        // Track closing braces
        if (closeBraces > 0) {
            insideBlock = Math.max(0, insideBlock - closeBraces);
        }

        // Skip properties inside blocks
        if (insideBlock > 0) {
            continue;
        }

        // Extract nodes from edges (for sequence diagrams, etc.)
        if (EDGE_ARROW_TYPES_REGEX.test(trimmedLine)) {
            const edgeMatch = trimmedLine.match(EDGE_NODE_EXTRACTION_REGEX);
            if (edgeMatch) {
                const sourceNode = edgeMatch[1].trim();
                const targetNode = edgeMatch[2]?.trim();

                // Extract leaf names for compound paths
                const sourceLeaf = extractLeafNodeName(sourceNode);
                const targetLeaf = targetNode ? extractLeafNodeName(targetNode) : null;

                // Add source node if valid and not already added
                if (sourceLeaf && !isSpecialConstruct(sourceLeaf) && !allNodes.some(n => n.id === sourceLeaf)) {
                    allNodes.push({
                        id: sourceLeaf,
                        label: sourceLeaf,
                        range: { start: i, end: i },
                        blockEnd: i
                    });
                }

                // Add target node if valid and not already added
                if (targetLeaf && !isSpecialConstruct(targetLeaf) && !allNodes.some(n => n.id === targetLeaf)) {
                    allNodes.push({
                        id: targetLeaf,
                        label: targetLeaf,
                        range: { start: i, end: i },
                        blockEnd: i
                    });
                }
            }
            continue;
        }

        // Match simple property lines (skip these)
        if (trimmedLine.includes(':') && isPropertyLine(trimmedLine)) {
            continue;
        }
    }

    // Second pass: Filter to only innermost/leaf nodes (nodes that don't contain other nodes)
    const leafNodes = allNodes.filter(node => {
        // Check if any other node is nested inside this node's block
        const hasNestedNodes = allNodes.some(otherNode =>
            otherNode !== node &&
            otherNode.range.start > node.range.start &&
            otherNode.blockEnd < node.blockEnd
        );
        return !hasNestedNodes; // Keep only nodes without nested children
    });

    // Return without blockEnd property
    return leafNodes.map(({ blockEnd, ...node }) => node);
}

/**
 * Check if a line is a property definition
 */
function isPropertyLine(line: string): boolean {
    const properties = [
        'icon', 'shape', 'style', 'fill', 'stroke', 'opacity',
        'bold', 'italic', 'underline', 'font-size', 'font-color',
        'width', 'height', 'near', 'label', 'direction', 'tooltip'
    ];

    const trimmed = line.trim();
    return properties.some(prop =>
        trimmed.startsWith(prop + ':') ||
        trimmed.startsWith(prop + '.')
    );
}

/**
 * Check if a node ID is a special D2 construct that shouldn't have icons
 */
function isSpecialConstruct(nodeId: string): boolean {
    const specialConstructs = [
        'title', 'label', 'style', 'classes', 'vars', 'layers', 'scenarios', 'steps', 'notes'
    ];

    return specialConstructs.includes(nodeId.toLowerCase());
}

/**
 * Helper function to scan a node block and find icon/shape properties at immediate child level only
 * Returns { iconLineIndex, shapeLineIndex, blockEndIndex }
 */
function scanNodeBlock(
    lines: string[],
    startLine: number,
    checkIcon: boolean = true,
    checkShape: boolean = true
): { iconLineIndex: number; shapeLineIndex: number; blockEndIndex: number } {
    let iconLineIndex = -1;
    let shapeLineIndex = -1;
    let blockEndIndex = -1;
    let braceCount = 1;
    let nestedDepth = 0; // Track nesting depth to ignore nested blocks

    for (let j = startLine + 1; j < lines.length && braceCount > 0; j++) {
        const blockLine = lines[j].trim();

        // Only check for icon/shape at the immediate child level (nestedDepth === 0)
        if (nestedDepth === 0) {
            if (checkIcon && ICON_PROPERTY_REGEX.test(blockLine)) {
                iconLineIndex = j; // Always take the last occurrence
            }
            if (checkShape && blockLine.startsWith('shape:')) {
                shapeLineIndex = j; // Always take the last occurrence
            }
        }

        const openBraces = (blockLine.match(/{/g) || []).length;
        const closeBraces = (blockLine.match(/}/g) || []).length;

        if (openBraces > 0) {
            nestedDepth += openBraces;
        }

        braceCount += openBraces - closeBraces;

        if (closeBraces > 0) {
            nestedDepth = Math.max(0, nestedDepth - closeBraces);
        }

        if (braceCount === 0) {
            blockEndIndex = j;
            break;
        }
    }

    return { iconLineIndex, shapeLineIndex, blockEndIndex };
}

/**
 * Insert icon URL into D2 node definition
 * Creates a node block if it doesn't exist (for sequence diagrams, etc.)
 */
export function insertIconIntoNode(
    d2Code: string,
    nodeId: string,
    iconUrl: string,
    preferredStartLine?: number,
    useImageShape: boolean = false
): string {
    const lines = d2Code.split('\n');
    const escapedNodeId = escapeRegexChars(nodeId);

    // Use regex builder function to match node block with optional label
    const nodePattern = buildNodeBlockPattern(escapedNodeId);

    let nodeBlockFound = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const nodeMatch = line.match(nodePattern);

        // Find the node block definition (extract node ID to verify exact match)
        if (nodeMatch) {
            // Extract the actual node ID from the line to verify it's an exact match
            const nodeIdExtractionPattern = buildNodeIdExtractionPattern(escapedNodeId);
            const lineNodeIdMatch = line.match(nodeIdExtractionPattern);
            if (lineNodeIdMatch && lineNodeIdMatch[1] === nodeId) {
                // If a preferred start line is provided, ensure we match that specific block
                if (typeof preferredStartLine === 'number' && i !== preferredStartLine) {
                    // Not the block we're targeting, continue searching
                    continue;
                }
                nodeBlockFound = true;
                const indent = line.match(/^\s*/)?.[0] || '';
                const blockIndent = indent + '  ';

                // Scan the block to find existing icon/shape at immediate child level only
                const scanResult = scanNodeBlock(lines, i, true, true);
                let { iconLineIndex, shapeLineIndex, blockEndIndex } = scanResult;

                // Find ALL shape lines (for cleanup of duplicates)
                const allShapeLines: number[] = [];
                if (blockEndIndex !== -1) {
                    let nestedDepth = 0;
                    for (let k = i + 1; k < blockEndIndex; k++) {
                        const line = lines[k].trim();
                        const openBraces = (line.match(/{/g) || []).length;
                        const closeBraces = (line.match(/}/g) || []).length;

                        if (openBraces > 0) nestedDepth += openBraces;

                        if (nestedDepth === 0 && line.startsWith('shape:')) {
                            allShapeLines.push(k);
                        }

                        if (closeBraces > 0) nestedDepth = Math.max(0, nestedDepth - closeBraces);
                    }
                }

                // If icon already exists, update it
                if (iconLineIndex !== -1) {
                    lines[iconLineIndex] = `${blockIndent}icon: "${iconUrl}"`;

                    // Add or update shape if useImageShape is true
                    if (useImageShape) {
                        if (shapeLineIndex !== -1) {
                            // Remove duplicate shape lines (all except the last one)
                            if (allShapeLines.length > 1) {
                                // Remove from end to start to maintain indices
                                for (let idx = allShapeLines.length - 2; idx >= 0; idx--) {
                                    lines.splice(allShapeLines[idx], 1);
                                    // Adjust indices after deletion
                                    if (allShapeLines[idx] < iconLineIndex) iconLineIndex--;
                                    if (allShapeLines[idx] < shapeLineIndex) shapeLineIndex--;
                                }
                            }

                            lines[shapeLineIndex] = `${blockIndent}shape: image`;
                        } else {
                            // Insert shape after icon
                            lines.splice(iconLineIndex + 1, 0, `${blockIndent}shape: image`);
                        }
                    } else if (allShapeLines.length > 1) {
                        // Even if not using image shape, clean up duplicates
                        for (let idx = allShapeLines.length - 2; idx >= 0; idx--) {
                            lines.splice(allShapeLines[idx], 1);
                        }
                    }
                } else {
                    // Add icon property only - D2 will overlay it on the existing shape
                    // Don't add shape: image or width/height as those affect the node, not the icon
                    let insertIndex = shapeLineIndex !== -1 ? shapeLineIndex + 1 : i + 1;

                    // Clean up duplicate shape lines first (if any)
                    if (allShapeLines.length > 1) {
                        for (let idx = allShapeLines.length - 2; idx >= 0; idx--) {
                            const lineToRemove = allShapeLines[idx];
                            lines.splice(lineToRemove, 1);
                            // Adjust indices after deletion
                            if (lineToRemove < insertIndex) {
                                insertIndex--;
                            }
                            if (lineToRemove < shapeLineIndex && shapeLineIndex !== -1) {
                                shapeLineIndex--;
                            }
                        }
                    }

                    lines.splice(insertIndex, 0, `${blockIndent}icon: "${iconUrl}"`);

                    // Add shape: image if needed
                    if (useImageShape) {
                        if (shapeLineIndex !== -1) {
                            // Shape exists, replace it
                            lines[shapeLineIndex] = `${blockIndent}shape: image`;
                        } else {
                            // No shape exists, add new one
                            lines.splice(insertIndex + 1, 0, `${blockIndent}shape: image`);
                        }
                    }
                }

                break;
            }
        }
    }

    // If no node block found, create one before the first edge reference
    if (!nodeBlockFound) {
        // Find where to insert the node definition
        let insertIndex = 0;
        let foundShapeDefinition = false;
        let foundTitle = false;
        let lastNodeBlock = -1;

        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trim();

            // Skip title blocks
            if (trimmed.startsWith('title:')) {
                foundTitle = true;
                // Find the end of title block
                let braceCount = (trimmed.match(/{/g) || []).length;
                if (braceCount > 0) {
                    for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                        braceCount += (lines[j].match(/{/g) || []).length;
                        braceCount -= (lines[j].match(/}/g) || []).length;
                        if (braceCount === 0) {
                            insertIndex = j + 1;
                            break;
                        }
                    }
                }
                continue;
            }

            // Skip shape definitions
            if (trimmed.startsWith('shape:')) {
                foundShapeDefinition = true;
                insertIndex = i + 1;
                continue;
            }

            // Track existing node blocks (to insert after the last one)
            // Match any identifier followed by : { (more flexible pattern)
            const nodeBlockMatch = trimmed.match(NODE_BLOCK_REGEX);
            if (nodeBlockMatch) {
                let braceCount = (trimmed.match(/{/g) || []).length;
                if (braceCount > 0) {
                    for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                        braceCount += (lines[j].match(/{/g) || []).length;
                        braceCount -= (lines[j].match(/}/g) || []).length;
                        if (braceCount === 0) {
                            lastNodeBlock = j;
                            insertIndex = j + 1;
                            break;
                        }
                    }
                }
                continue;
            }

            // Insert before first line that references this node (only if no node blocks found)
            // For sequence diagrams the first appearance is usually in an edge line
            // so allow edge lines to set the insertion point so participants keep edge order.
            if (lastNodeBlock === -1) {
                if (trimmed.includes(nodeId)) {
                    insertIndex = i;
                    break;
                }
            }
        }

        // Create node block with icon
        // Add blank line before for better formatting, unless at start of file
        const iconLine = `  icon: "${iconUrl}"`;
        const shapeLine = useImageShape ? '  shape: image' : null;

        const newBlock = insertIndex > 0
            ? ['', `${nodeId}: {`, iconLine, ...(shapeLine ? [shapeLine] : []), `}`]
            : [`${nodeId}: {`, iconLine, ...(shapeLine ? [shapeLine] : []), `}`];

        // Safety check: make sure we're not inserting in the middle of another structure
        if (insertIndex < lines.length) {
            const lineAtInsert = lines[insertIndex]?.trim() || '';

            // Don't insert if we're about to break an edge or other statement
            const isUnsafeLocation = EDGE_ARROW_TYPES_REGEX.test(lineAtInsert) ||
                lineAtInsert.includes('}') && !lineAtInsert.startsWith('}');

            if (isUnsafeLocation) {
                // Find a safer location (end of file or after last closing brace)
                insertIndex = lines.length;
            }
        }

        lines.splice(insertIndex, 0, ...newBlock);
    }

    return lines.join('\n');
}

/**
 * Escape special regex characters
 */
function escapeRegexChars(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check if node already has an icon
 */
export function nodeHasIcon(d2Code: string, nodeId: string, preferredStartLine?: number): boolean {
    // Strip D2 label separator if present (nodeId::Label -> nodeId)
    let cleanedNodeId = nodeId;
    const doubleColonIndex = nodeId.indexOf('::');
    if (doubleColonIndex !== -1) {
        cleanedNodeId = nodeId.substring(0, doubleColonIndex);
    }

    // For nested nodes (e.g., "aws_cloud.vpc.ec2_group.ec2_2"), extract the local node name
    const localNodeId = cleanedNodeId.includes('.') ? cleanedNodeId.split('.').pop()! : cleanedNodeId;
    
    const lines = d2Code.split('\n');
    const escapedNodeId = escapeRegexChars(localNodeId);
    // Use regex builder function to match node block with optional label
    const nodePattern = buildNodeBlockPattern(escapedNodeId);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (nodePattern.test(line)) {
            // Verify exact match by extracting the node ID
            const nodeIdExtractionPattern = buildNodeIdExtractionPattern(escapedNodeId);
            const nodeIdMatch = line.match(nodeIdExtractionPattern);
            if (nodeIdMatch && nodeIdMatch[1] === localNodeId) {
                // If a preferred start line is provided, ensure we match that specific block
                if (typeof preferredStartLine === 'number' && i !== preferredStartLine) {
                    continue;
                }
                // Found the node block, check inside for icon property at immediate child level only
                const { iconLineIndex } = scanNodeBlock(lines, i, true, false);
                return iconLineIndex !== -1;
            }
        }
    }

    return false;
}
