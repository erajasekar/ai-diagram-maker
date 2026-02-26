/**
 * Icon Shape Optimizer Service
 * 
 * Provides structure-based shape optimization for nodes with icons.
 * Auto-applies shape:image to standalone/leaf nodes.
 * Preserves manual control for containers and nested nodes.
 */

import { ICON_SHAPE_CONFIG } from '@/lib/constants/icon-shape-config';
import {
    LABEL_PROPERTY_REGEX,
    SHAPE_PROPERTY_REGEX,
    CHILD_NODE_REGEX,
    buildNodeDefinitionPattern,
    buildEdgeConnectionPattern,
    REGEX_ESCAPE_PATTERN,
    NESTED_NODE_PATH_REGEX,
    OPEN_BRACE_REGEX,
    CLOSE_BRACE_REGEX,
    FIRST_NON_WHITESPACE_REGEX,
    LEADING_TRAILING_QUOTES_REGEX,
    MD_BOLD_STAR,
    HEADING_REGEX,
} from '@/lib/d2-parser/parser/regex-constants';
import { dedent } from '@/lib/d2-parser/parser/helpers';
import { nodeHasIcon } from './d2-node-extraction';

/**
 * Node context information for shape decisions
 */
export interface NodeContext {
    // Identity
    id: string;
    label?: string;

    // Structure
    hasLabel: boolean;
    labelLength: number;
    isContainer: boolean;
    isNested: boolean; // NEW: True if node is part of nested structure (contains dots in path)

    // Connections
    connectionCount: number;

    // Current state
    currentShape?: string;
    hasIcon: boolean;
}

/**
 * Check if a node is nested (part of a parent hierarchy)
 * 
 * A node is nested if:
 * 1. Its ID contains dots (e.g., "aws_cloud.vpc.ec2" when referenced in edges)
 * 2. OR its definition appears inside an indented block in D2 code (inside a container)
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns true if node is nested within a parent structure
 */
export function isNodeNested(d2Code: string, nodeId: string): boolean {
    console.log('🔎 [isNodeNested] Called for node:', nodeId, '| d2Code length:', d2Code?.length || 0);

    // Check 1: Does the node ID contain dots? (referenced with full path)
    if (NESTED_NODE_PATH_REGEX.test(nodeId)) {
        console.log('  🔗 [isNodeNested] Node has dots in ID:', nodeId);
        return true;
    }

    // Check 2: Is the node defined inside an indented block?
    const lines = d2Code.split('\n');
    const escapedNodeId = nodeId.replace(REGEX_ESCAPE_PATTERN, '\\$&');
    const nodePattern = new RegExp(`^(\\s+)${escapedNodeId}:`);

    console.log('  🔍 [isNodeNested] Searching for pattern:', `^(\\s+)${escapedNodeId}:`, '| Total lines:', lines.length);

    for (const line of lines) {
        const match = line.match(nodePattern);
        if (match) {
            // If node definition is indented, it's nested inside a parent
            const indent = match[1];
            const isIndented = indent.length > 0;
            console.log(`  ${isIndented ? '✅' : '❌'} [isNodeNested] Node "${nodeId}" definition indent: ${indent.length} spaces`);
            return isIndented;
        }
    }

    console.log('  ❌ [isNodeNested] Node not nested:', nodeId);
    return false;
}

/**
 * Analyze a node's context from D2 code
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node to analyze
 * @returns NodeContext with structural information
 */
export function analyzeNodeContext(
    d2Code: string,
    nodeId: string
): NodeContext {
    // Extract basic node info
    const nodeInfo = extractNodeInfo(d2Code, nodeId);

    // Determine if node has a label
    const hasLabel = !!(nodeInfo.label && nodeInfo.label !== nodeId);
    const labelLength = nodeInfo.label?.length || 0;

    // Check if node is a container (has children)
    const isContainer = hasChildren(d2Code, nodeId);

    // Check if node is nested (part of parent hierarchy)
    const isNested = isNodeNested(d2Code, nodeId);

    // Count connections (edges)
    const connectionCount = countConnections(d2Code, nodeId);

    // Check if node already has an icon
    const hasIcon = nodeHasIcon(d2Code, nodeId);

    const context = {
        id: nodeId,
        label: nodeInfo.label,
        hasLabel,
        labelLength,
        isContainer,
        isNested,
        connectionCount,
        currentShape: nodeInfo.shape,
        hasIcon,
    };

    console.log('🔍 [analyzeNodeContext]', {
        nodeId,
        label: nodeInfo.label,
        currentShape: nodeInfo.shape,
        isContainer,
        isNested,
        hasLabel,
        labelLength,
        connectionCount,
        hasIcon
    });

    return context;
}

/**
 * Decide if a node should use shape: image
 * 
 * Structure-Based Logic with Configurable Filters:
 * - Auto-apply shape:image to standalone/leaf nodes (not containers, not nested)
 * - Additional filters: short labels and low connection count
 * - Preserve manual control for containers and nested nodes
 * 
 * @param context - Node context information
 * @returns true if shape: image should be automatically applied
 */
export function shouldUseImageShape(context: NodeContext): boolean {
    // Feature flag check
    if (!ICON_SHAPE_CONFIG.ENABLE_SHAPE_OPTIMIZATION) {
        return false;
    }

    // Skip if already using image shape
    if (context.currentShape === 'image') {
        return false;
    }

    // Never override protected shapes
    if (context.currentShape &&
        ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(context.currentShape as any)) {
        return false;
    }

    // RULE 1: Containers need manual control
    // Containers need visual boundaries for their children
    if (context.isContainer) {
        return false;
    }

    // RULE 2: Nested nodes need manual control
    // Nested nodes are part of a hierarchy, user may want specific shapes
    if (context.isNested) {
        return false;
    }

    // RULE 3: Label length filter (configurable)
    // Only apply shape:image if label is short enough for icon-only display
    if (context.hasLabel && context.labelLength > ICON_SHAPE_CONFIG.MAX_SHORT_LABEL_LENGTH) {
        return false;
    }

    // RULE 4: Connection count filter (configurable)
    // Nodes with many connections may need visible boundaries
    if (context.connectionCount > ICON_SHAPE_CONFIG.MAX_CONNECTIONS_FOR_IMAGE_SHAPE) {
        return false;
    }

    // RULE 5: Auto-apply shape:image to standalone/leaf nodes
    // These are simple nodes that benefit from icon-only visualization
    // No container responsibilities, no nested context, short label, low connections
    return true;
}

/** Extract a search-friendly title from markdown content (e.g. "**Console UI**" -> "Console UI") */
function extractTitleFromMarkdown(mdContent: string): string {
    const lines = mdContent.split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const boldMatch = trimmed.match(MD_BOLD_STAR);
        if (boldMatch) return trimmed.replace(MD_BOLD_STAR, '$1').trim();
        const headingMatch = trimmed.match(HEADING_REGEX);
        if (headingMatch) return headingMatch[1].trim();
        return trimmed;
    }
    return '';
}

/**
 * Extract basic node information from D2 code
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns Node information (label, shape, etc.)
 */
export function extractNodeInfo(
    d2Code: string,
    nodeId: string
): { label?: string; shape?: string } {
    // For nested nodes (e.g., "vpc.gce_instance"), extract the local node name
    const localNodeId = nodeId.includes('.') ? nodeId.split('.').pop()! : nodeId;

    const lines = d2Code.split('\n');
    let inNodeBlock = false;
    let braceCount = 0;

    let label: string | undefined;
    let shape: string | undefined;

    const escapedNodeId = escapeRegex(localNodeId);
    const nodePattern = buildNodeDefinitionPattern(escapedNodeId);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Check for node definition
        if (!inNodeBlock) {
            const nodeMatch = trimmed.match(nodePattern);

            if (nodeMatch) {
                inNodeBlock = true;

                // Extract label if present
                if (nodeMatch[1]) {
                    label = nodeMatch[1].trim();
                }

                // Count opening brace if present
                if (nodeMatch[2]) {
                    braceCount = 1;
                }

                continue;
            }
        }

        // If inside node block, look for properties
        if (inNodeBlock && braceCount > 0) {
            // Track braces
            braceCount += (trimmed.match(OPEN_BRACE_REGEX) || []).length;
            braceCount -= (trimmed.match(CLOSE_BRACE_REGEX) || []).length;

            // Extract label property
            const labelMatch = trimmed.match(LABEL_PROPERTY_REGEX);
            if (labelMatch) {
                const rawValue = labelMatch[1].trim().replace(LEADING_TRAILING_QUOTES_REGEX, '');
                if (rawValue === '|md' || rawValue.startsWith('|md')) {
                    // Multiline markdown block: collect lines until closing |
                    const mdLines: string[] = [];
                    for (let j = i + 1; j < lines.length; j++) {
                        const t = lines[j].trim();
                        if (t === '|') break;
                        mdLines.push(lines[j]);
                    }
                    if (mdLines.length > 0) {
                        const content = dedent(mdLines.join('\n')).trim();
                        label = extractTitleFromMarkdown(content) || content.split('\n')[0]?.trim() || rawValue;
                    } else {
                        label = rawValue;
                    }
                } else {
                    label = rawValue;
                }
            }

            // Extract shape property
            const shapeMatch = trimmed.match(SHAPE_PROPERTY_REGEX);
            if (shapeMatch) {
                shape = shapeMatch[1];
            }

            // Exit node block when braces balanced
            if (braceCount === 0) {
                break;
            }
        }
    }

    return { label, shape };
}

/**
 * Check if a node has children (is a container)
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns true if node has children
 */
export function hasChildren(d2Code: string, nodeId: string): boolean {
    // For nested nodes (e.g., "vpc.gce_instance"), extract the local node name
    const localNodeId = nodeId.includes('.') ? nodeId.split('.').pop()! : nodeId;

    console.log('  🔍 [hasChildren] Called for node:', nodeId, '| Local ID:', localNodeId);

    const lines = d2Code.split('\n');
    let inNodeBlock = false;
    let braceCount = 0;
    let depth = 0;
    let childrenFound: string[] = [];

    for (const line of lines) {
        const trimmed = line.trim();

        // Find node block start (using local node name)
        if (!inNodeBlock && trimmed.startsWith(`${localNodeId}:`)) {
            inNodeBlock = true;
            console.log('  📦 Found node block at line:', line);
            if (trimmed.includes('{')) {
                braceCount = 1;
                depth = line.search(FIRST_NON_WHITESPACE_REGEX); // Indentation level
                console.log('  📏 Block depth:', depth);
            }
            continue;
        }

        if (inNodeBlock && braceCount > 0) {
            // Update brace count
            braceCount += (trimmed.match(OPEN_BRACE_REGEX) || []).length;
            braceCount -= (trimmed.match(CLOSE_BRACE_REGEX) || []).length;

            // Check for child nodes (indented more than parent)
            const lineIndent = line.search(FIRST_NON_WHITESPACE_REGEX);
            const childMatch = trimmed.match(CHILD_NODE_REGEX);

            if (lineIndent > depth && childMatch) {
                childrenFound.push(trimmed);
                console.log('  ✅ Found child node:', trimmed, '(indent:', lineIndent, '>');
            } else if (lineIndent > depth) {
                console.log('  ⏭️  Skipped (property):', trimmed);
            }

            // Exit when braces balanced
            if (braceCount === 0) {
                break;
            }
        }
    }

    const hasChildren = childrenFound.length > 0;
    console.log('  ', hasChildren ? '✅' : '❌', '[hasChildren] Result for', nodeId, ':', hasChildren, '| Children count:', childrenFound.length);

    return hasChildren;
}

/**
 * Count connections (edges) for a node
 * 
 * Counts edges where node is source or target
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns Number of connections
 */
export function countConnections(d2Code: string, nodeId: string): number {
    // Escape special regex characters in nodeId
    const escapedId = escapeRegex(nodeId);

    // Use centralized pattern builder from regex constants
    const edgePattern = buildEdgeConnectionPattern(escapedId);

    const matches = d2Code.match(edgePattern) || [];
    return matches.length;
}

/**
 * Escape special regex characters
 * 
 * @param str - String to escape
 * @returns Escaped string safe for regex
 */
function escapeRegex(str: string): string {
    return str.replace(REGEX_ESCAPE_PATTERN, '\\$&');
}
