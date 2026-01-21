/**
 * Diagram Analyzer
 * Utility functions for detecting diagram types and analyzing diagram structure
 */

import type { D2Node } from '@/types/drawio';

/**
 * Result of diagram type detection
 */
export interface DiagramTypeInfo {
    isERD: boolean;
    isClassDiagram: boolean;
}

/**
 * Detect diagram types from shapes based on their shape property
 * 
 * @param shapes - Array of D2 nodes to analyze
 * @returns Object containing boolean flags for each detected diagram type
 */
export function detectDiagramTypes(shapes: D2Node[]): DiagramTypeInfo {
    return {
        isERD: shapes.some(s => s.shape === 'sql_table'),
        isClassDiagram: shapes.some(s => s.shape === 'class')
    };
}

/**
 * Detect container nodes (nodes that have children)
 * 
 * A node is considered a container if any other node has it as a parent.
 * Container nodes need special handling in Draw.io to properly nest child elements.
 * 
 * @param shapes - Array of D2 nodes to analyze
 * @returns Set of node IDs that are containers
 */
export function detectContainerNodes(shapes: D2Node[]): Set<string> {
    const containerIds = new Set<string>();

    shapes.forEach(node => {
        if (node.parent) {
            containerIds.add(node.parent);
        }
    });

    return containerIds;
}

/**
 * Check if the diagram is a sequence diagram
 * 
 * @param d2Diagram - The D2 diagram object to check
 * @returns True if the diagram is marked as a sequence diagram
 */
export function isSequenceDiagram(d2Diagram: any): boolean {
    return d2Diagram?.isSequenceDiagram === true;
}
