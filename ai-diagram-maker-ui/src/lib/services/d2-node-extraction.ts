/**
 * D2 node extraction utilities for icon enrichment
 */

import type { NodeInfo } from '@/types/icons';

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

            // Extract node ID from block definition
            const match = trimmedLine.match(/^([^:{]+):\s*{/);
            if (match) {
                const nodeId = match[1].trim();

                // Skip special constructs
                if (isSpecialConstruct(nodeId)) {
                    continue;
                }

                nodes.push({
                    id: nodeId,
                    label: nodeId,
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

        // Match node definitions outside blocks (edges, simple nodes)
        // Skip edges (contain -> or <-)
        if (trimmedLine.includes('->') || trimmedLine.includes('<-')) {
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
        'title', 'label', 'style', 'classes', 'vars', 'layers', 'scenarios', 'steps'
    ];

    return specialConstructs.includes(nodeId.toLowerCase());
}

/**
 * Insert icon URL into D2 node definition
 */
export function insertIconIntoNode(
    d2Code: string,
    nodeId: string,
    iconUrl: string
): string {
    const lines = d2Code.split('\n');
    const escapedNodeId = escapeRegexChars(nodeId);
    const nodePattern = new RegExp(`^\\s*${escapedNodeId}\\s*:\\s*\\{`);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Find the node block definition
        if (nodePattern.test(line)) {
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

                if (blockLine.startsWith('icon:')) {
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
                lines[iconLineIndex] = `${blockIndent}icon: ${iconUrl}`;
            } else {
                // Add icon property
                // If there's a shape property, add icon after it
                const insertIndex = shapeLineIndex !== -1 ? shapeLineIndex + 1 : i + 1;
                lines.splice(insertIndex, 0, `${blockIndent}icon: ${iconUrl}`);

                // Add shape: image if not present
                if (shapeLineIndex === -1) {
                    lines.splice(insertIndex, 0, `${blockIndent}shape: image`);
                }
            }

            break;
        }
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
    const nodePattern = new RegExp(`^\\s*${escapedNodeId}\\s*:\\s*\\{`);

    for (let i = 0; i < lines.length; i++) {
        if (nodePattern.test(lines[i])) {
            // Found the node block, check inside for icon property
            let braceCount = 1;
            for (let j = i + 1; j < lines.length && braceCount > 0; j++) {
                const blockLine = lines[j].trim();

                if (blockLine.startsWith('icon:')) {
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

    return false;
}
