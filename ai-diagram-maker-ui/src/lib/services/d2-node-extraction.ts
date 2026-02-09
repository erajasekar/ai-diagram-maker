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
    buildNodeIdExtractionPattern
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
 * Simplified parser that focuses on basic node definitions
 */
export function extractNodesForEnrichment(d2Code: string): NodeInfo[] {
    const nodes: NodeInfo[] = [];
    const lines = d2Code.split('\n');
    let insideBlock = 0;
    let insideMarkdown = false;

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

                nodes.push({
                    id: leafNode,
                    label: searchLabel,
                    range: { start: i, end: i }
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
                if (sourceLeaf && !isSpecialConstruct(sourceLeaf) && !nodes.some(n => n.id === sourceLeaf)) {
                    nodes.push({
                        id: sourceLeaf,
                        label: sourceLeaf,
                        range: { start: i, end: i }
                    });
                }

                // Add target node if valid and not already added
                if (targetLeaf && !isSpecialConstruct(targetLeaf) && !nodes.some(n => n.id === targetLeaf)) {
                    nodes.push({
                        id: targetLeaf,
                        label: targetLeaf,
                        range: { start: i, end: i }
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

    return nodes;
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
 * Insert icon URL into D2 node definition
 * Creates a node block if it doesn't exist (for sequence diagrams, etc.)
 */
export function insertIconIntoNode(
    d2Code: string,
    nodeId: string,
    iconUrl: string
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
                nodeBlockFound = true;
                const indent = line.match(/^\s*/)?.[0] || '';
                const blockIndent = indent + '  ';

                // Check if icon already exists in the block
                let iconLineIndex = -1;
                let shapeLineIndex = -1;
                let blockEndIndex = -1;
                let braceCount = 1;

                // Find the end of this block and check for existing icon/shape
                for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                    const blockLine = lines[j].trim();

                    if (ICON_PROPERTY_REGEX.test(blockLine)) {
                        iconLineIndex = j;
                    }
                    if (blockLine.startsWith('shape:')) {
                        shapeLineIndex = j;
                    }

                    braceCount += (blockLine.match(/{/g) || []).length;
                    braceCount -= (blockLine.match(/}/g) || []).length;

                    if (braceCount === 0) {
                        blockEndIndex = j;
                        break;
                    }
                }

                // If icon already exists, update it
                if (iconLineIndex !== -1) {
                    lines[iconLineIndex] = `${blockIndent}icon: "${iconUrl}"`;
                } else {
                    // Add icon property only - D2 will overlay it on the existing shape
                    // Don't add shape: image or width/height as those affect the node, not the icon
                    const insertIndex = shapeLineIndex !== -1 ? shapeLineIndex + 1 : i + 1;
                    lines.splice(insertIndex, 0, `${blockIndent}icon: "${iconUrl}"`);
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

            // Insert before first edge that references this node (only if no node blocks found)
            // Make sure we don't insert at a line that IS an edge (check line doesn't start with edge)
            if (lastNodeBlock === -1 && !trimmed.match(/^[A-Za-z_][\w\-]*\s*(?:->|<-|-->|<--)/)) {
                // Only set insertIndex if this line references the node in a non-edge context
                // This is conservative - we'll default to inserting at the end if uncertain
                const isEdgeLine = trimmed.includes('->') || trimmed.includes('<-') ||
                    trimmed.includes('-->') || trimmed.includes('<--');

                if (!isEdgeLine && trimmed.includes(nodeId) && trimmed.includes(':')) {
                    if (!foundShapeDefinition && !foundTitle) {
                        insertIndex = i;
                    }
                    break;
                }
            }
        }

        // Create node block with icon
        // Add blank line before for better formatting, unless at start of file
        const newBlock = insertIndex > 0
            ? ['', `${nodeId}: {`, `  icon: "${iconUrl}"`, `}`]
            : [`${nodeId}: {`, `  icon: "${iconUrl}"`, `}`];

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
export function nodeHasIcon(d2Code: string, nodeId: string): boolean {
    const lines = d2Code.split('\n');
    const escapedNodeId = escapeRegexChars(nodeId);
    // Use regex builder function to match node block with optional label
    const nodePattern = buildNodeBlockPattern(escapedNodeId);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (nodePattern.test(line)) {
            // Verify exact match by extracting the node ID
            const nodeIdExtractionPattern = buildNodeIdExtractionPattern(escapedNodeId);
            const nodeIdMatch = line.match(nodeIdExtractionPattern);
            if (nodeIdMatch && nodeIdMatch[1] === nodeId) {
                // Found the node block, check inside for icon property
                let braceCount = 1;
                for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                    const blockLine = lines[j].trim();

                    if (ICON_PROPERTY_REGEX.test(blockLine)) {
                        return true;
                    }

                    braceCount += (blockLine.match(/{/g) || []).length;
                    braceCount -= (blockLine.match(/}/g) || []).length;

                    if (braceCount === 0) {
                        break;
                    }
                }
                break;
            }
        }
    }

    return false;
}
