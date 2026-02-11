/**
 * Icon Shape Optimizer Service
 * 
 * Provides heuristic-based shape optimization for nodes with icons.
 * Uses configurable thresholds from icon-shape-config.ts
 */

import { ICON_SHAPE_CONFIG } from '@/lib/constants/icon-shape-config';
import {
    LABEL_PROPERTY_REGEX,
    SHAPE_PROPERTY_REGEX,
    CHILD_NODE_REGEX,
    buildNodeDefinitionPattern,
    buildEdgeConnectionPattern,
    REGEX_ESCAPE_PATTERN,
} from '@/lib/d2-parser/parser/regex-constants';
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

    // Connections
    connectionCount: number;

    // Current state
    currentShape?: string;
    hasIcon: boolean;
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
    
    // Count connections (edges)
    const connectionCount = countConnections(d2Code, nodeId);
    
    // Check if node already has an icon
    const hasIcon = nodeHasIcon(d2Code, nodeId);
    
    return {
        id: nodeId,
        label: nodeInfo.label,
        hasLabel,
        labelLength,
        isContainer,
        connectionCount,
        currentShape: nodeInfo.shape,
        hasIcon,
    };
}

/**
 * Decide if a node should use shape: image
 * 
 * Uses heuristic rules with configurable thresholds.
 * Fast, deterministic, no API calls.
 * 
 * @param context - Node context information
 * @returns true if shape: image should be applied
 */
export function shouldUseImageShape(context: NodeContext): boolean {
    // Feature flag check
    if (!ICON_SHAPE_CONFIG.ENABLE_SHAPE_OPTIMIZATION) {
        return false;
    }
    
    // Never override protected shapes
    if (context.currentShape && 
        ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(context.currentShape as any)) {
        return false;
    }
    
    // Don't override existing non-rectangle shapes
    if (context.currentShape && context.currentShape !== 'rectangle') {
        return false;
    }
    
    // Don't use image shape for containers
    // Containers need visual boundaries for their children
    if (context.isContainer) {
        return false;
    }
    
    // Rule 1: Unlabeled nodes → Use image shape
    // The icon IS the node, no text needed
    if (!context.hasLabel) {
        return true;
    }
    
    // Rule 2: Short labels + few connections → Use image shape
    // Examples: "AWS", "DB", "API" with 0-1 connections
    // These are likely service icons or logos
    if (
        context.labelLength <= ICON_SHAPE_CONFIG.MAX_SHORT_LABEL_LENGTH &&
        context.connectionCount <= ICON_SHAPE_CONFIG.MAX_CONNECTIONS_FOR_IMAGE_SHAPE
    ) {
        return true;
    }
    
    // Default: Use regular shape with icon overlay
    // This works well for labeled nodes with multiple connections
    return false;
}

/**
 * Extract basic node information from D2 code
 * 
 * @param d2Code - The complete D2 code
 * @param nodeId - The ID of the node
 * @returns Node information (label, shape, etc.)
 */
function extractNodeInfo(
    d2Code: string,
    nodeId: string
): { label?: string; shape?: string } {
    const lines = d2Code.split('\n');
    let inNodeBlock = false;
    let braceCount = 0;
    
    let label: string | undefined;
    let shape: string | undefined;
    
    const escapedNodeId = escapeRegex(nodeId);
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
            braceCount += (trimmed.match(/{/g) || []).length;
            braceCount -= (trimmed.match(/}/g) || []).length;
            
            // Extract label property
            const labelMatch = trimmed.match(LABEL_PROPERTY_REGEX);
            if (labelMatch) {
                label = labelMatch[1].trim().replace(/^["']|["']$/g, '');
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
function hasChildren(d2Code: string, nodeId: string): boolean {
    const lines = d2Code.split('\n');
    let inNodeBlock = false;
    let braceCount = 0;
    let depth = 0;
    
    for (const line of lines) {
        const trimmed = line.trim();
        
        // Find node block start
        if (!inNodeBlock && trimmed.startsWith(`${nodeId}:`)) {
            inNodeBlock = true;
            if (trimmed.includes('{')) {
                braceCount = 1;
                depth = line.search(/\S/); // Indentation level
            }
            continue;
        }
        
        if (inNodeBlock && braceCount > 0) {
            // Update brace count
            braceCount += (trimmed.match(/{/g) || []).length;
            braceCount -= (trimmed.match(/}/g) || []).length;
            
            // Check for child nodes (indented more than parent)
            const lineIndent = line.search(/\S/);
            if (lineIndent > depth && trimmed.match(CHILD_NODE_REGEX)) {
                return true; // Found a child node
            }
            
            // Exit when braces balanced
            if (braceCount === 0) {
                break;
            }
        }
    }
    
    return false;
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
