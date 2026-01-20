/**
 * D2 to Draw.io Converter
 * Main orchestrator for converting D2 compiled JSON diagram to Draw.io XML format (mxGraphModel)
 */

import type { D2Diagram, D2Node, D2ToDrawioConfig } from '@/types/drawio';
import { DEFAULT_DRAWIO_CONFIG } from '@/lib/constants/drawio-constants';
import { extractShapesAndEdges } from './utils/d2-extractors';
import { normalizeDiagramGeometry } from './utils/geometry-utils';
import { scaleClassDiagramGeometry } from './diagram-types/class-diagram-utils';
import { convertSequenceDiagramToDrawio } from './diagram-types/sequence-diagram-converter';
import { createVertexCell, createEdgeCell } from './builders/cell-builders';
import { buildDrawioXml } from './builders/xml-builder';

/**
 * Convert D2 diagram JSON to Draw.io XML
 * 
 * @param d2Diagram - The compiled D2 diagram JSON
 * @param config - Optional configuration for conversion
 * @returns Draw.io XML string (mxGraphModel format)
 */
export function convertD2ToDrawio(
    d2Diagram: D2Diagram,
    config: D2ToDrawioConfig = {}
): string {
    const finalConfig: Required<D2ToDrawioConfig> = {
        ...DEFAULT_DRAWIO_CONFIG,
        shapeStyleMap: {},
        edgeStyleMap: {},
        ...config
    };

    // Extract shapes and edges from D2 diagram structure
    const extracted = extractShapesAndEdges(d2Diagram);
    const normalized = normalizeDiagramGeometry(extracted.shapes, extracted.edges);

    // Detect diagram types
    const isERD = normalized.shapes.some(s => s.shape === 'sql_table');
    const isClassDiagram = normalized.shapes.some(s => s.shape === 'class');
    const isSequenceDiagram = (d2Diagram as any).isSequenceDiagram === true;

    // For sequence diagrams, use special rendering logic
    if (isSequenceDiagram) {
        return convertSequenceDiagramToDrawio(normalized.shapes, normalized.edges, finalConfig);
    }

    // Class diagrams need special geometry normalization
    const classAdjusted = isClassDiagram
        ? scaleClassDiagramGeometry(normalized.shapes, normalized.edges)
        : normalized;

    const { shapes, edges } = classAdjusted;

    const nodeById = new Map<string, D2Node>(shapes.map(s => [s.id, s]));

    // Detect container nodes (nodes that have child nodes)
    const containerNodeIds = new Set<string>();
    shapes.forEach(node => {
        if (node.parent) {
            containerNodeIds.add(node.parent);
        }
    });

    // Generate unique IDs for cells
    let cellIdCounter = 2;
    const nodeIdMap = new Map<string, string>();

    // Build mxCells for shapes (vertices)
    const vertexCells: string[] = [];
    shapes.forEach((node) => {
        const cellId = String(cellIdCounter++);
        nodeIdMap.set(node.id, cellId);

        const isContainer = containerNodeIds.has(node.id);
        const cell = createVertexCell(node, cellId, finalConfig, cellIdCounter, isContainer);

        // For sql_table shapes, cell returns array of cells (parent + children)
        if (Array.isArray(cell)) {
            vertexCells.push(...cell);
            cellIdCounter += cell.length - 1;
        } else {
            vertexCells.push(cell);
        }
    });

    // Build mxCells for edges (connections)
    const edgeCells: string[] = [];
    const edgePairs = new Map<string, number>();
    const outgoingEdgeIndexBySource = new Map<string, number>();

    edges.forEach((edge, edgeIndex) => {
        const cellId = String(cellIdCounter++);
        const sourceCellId = nodeIdMap.get(edge.source);
        const targetCellId = nodeIdMap.get(edge.target);

        if (sourceCellId && targetCellId) {
            // Check for bidirectional edges
            const pairKey = [edge.source, edge.target].sort().join('||');
            const pairCount = edgePairs.get(pairKey) || 0;
            edgePairs.set(pairKey, pairCount + 1);

            const isBidirectional = pairCount > 0;
            const isReturnEdge = edge.source > edge.target;

            const outgoingIndex = outgoingEdgeIndexBySource.get(edge.source) ?? 0;
            outgoingEdgeIndexBySource.set(edge.source, outgoingIndex + 1);

            const sourceNode = nodeById.get(edge.source);
            const targetNode = nodeById.get(edge.target);

            let classExitX = 1;
            let classEntryX = 0;
            let classEntryY = 0.5;

            if (sourceNode && targetNode) {
                const sourceCenterX = (sourceNode.position?.x ?? 0) + (sourceNode.width ?? 0) / 2;
                const targetCenterX = (targetNode.position?.x ?? 0) + (targetNode.width ?? 0) / 2;
                const sourceCenterY = (sourceNode.position?.y ?? 0) + (sourceNode.height ?? 0) / 2;
                const targetCenterY = (targetNode.position?.y ?? 0) + (targetNode.height ?? 0) / 2;

                if (targetCenterX < sourceCenterX) {
                    classExitX = 0;
                    classEntryX = 1;
                }

                const dy = targetCenterY - sourceCenterY;
                if (Math.abs(dy) > 80) {
                    classEntryY = dy < 0 ? 0.25 : 0.75;
                }
            }

            const sourceBox = sourceNode
                ? {
                    x: sourceNode.position?.x ?? 0,
                    y: sourceNode.position?.y ?? 0,
                    width: sourceNode.width ?? 0,
                    height: sourceNode.height ?? 0,
                }
                : undefined;

            const targetBox = targetNode
                ? {
                    x: targetNode.position?.x ?? 0,
                    y: targetNode.position?.y ?? 0,
                    width: targetNode.width ?? 0,
                    height: targetNode.height ?? 0,
                }
                : undefined;

            const cell = createEdgeCell(
                edge,
                cellId,
                sourceCellId,
                targetCellId,
                isBidirectional,
                isReturnEdge,
                isERD,
                isClassDiagram,
                outgoingIndex,
                classExitX,
                classEntryX,
                classEntryY,
                sourceBox,
                targetBox,
                edgeIndex,
                edges.length
            );
            edgeCells.push(cell);
        } else {
            console.warn(`Skipping edge ${edge.id}: source or target not found`);
        }
    });

    return buildDrawioXml(vertexCells, edgeCells);
}

/**
 * Validate if a D2 diagram has content that can be converted
 */
export function canConvertToDrawio(d2Diagram: D2Diagram | null | undefined): boolean {
    if (!d2Diagram) return false;

    const { shapes, edges } = extractShapesAndEdges(d2Diagram);
    return shapes.length > 0 || edges.length > 0;
}
