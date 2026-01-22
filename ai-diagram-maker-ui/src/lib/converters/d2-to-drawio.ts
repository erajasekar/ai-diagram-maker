/**
 * D2 to Draw.io Converter
 * Main orchestrator for converting D2 compiled JSON diagram to Draw.io XML format (mxGraphModel)
 */

import type { D2Diagram, D2Node, D2ToDrawioConfig } from '@/types/drawio';
import { DEFAULT_DRAWIO_CONFIG } from '@/lib/constants/drawio-constants';
import { extractShapesAndEdges } from './drawio/d2-extractors';
import { normalizeDiagramGeometry } from './drawio/geometry/geometry-utils';
import { scaleClassDiagramGeometry } from './drawio/diagram-types/class-diagram-utils';
import { convertSequenceDiagramToDrawio } from './drawio/diagram-types/sequence-diagram-converter';
import { buildDrawioXml } from './drawio/xml-builder';
import { detectDiagramTypes, detectContainerNodes, isSequenceDiagram } from './drawio/diagram-analyzer';
import { buildVertexCells, buildEdgeCells } from './drawio/cells/cell-factory';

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
    // Merge user config with defaults
    const finalConfig: Required<D2ToDrawioConfig> = {
        ...DEFAULT_DRAWIO_CONFIG,
        shapeStyleMap: {},
        edgeStyleMap: {},
        ...config
    };

    // Extract and normalize diagram structure
    const extracted = extractShapesAndEdges(d2Diagram);
    const normalized = normalizeDiagramGeometry(extracted.shapes, extracted.edges);

    // Check for sequence diagram first (different conversion path)
    if (isSequenceDiagram(d2Diagram)) {
        return convertSequenceDiagramToDrawio(normalized.shapes, normalized.edges, finalConfig);
    }

    // Detect diagram types for special handling
    const { isERD, isClassDiagram } = detectDiagramTypes(normalized.shapes);

    // Apply class diagram-specific geometry adjustments
    const { shapes, edges } = isClassDiagram
        ? scaleClassDiagramGeometry(normalized.shapes, normalized.edges)
        : normalized;

    // Build node lookup structures
    const nodeById = new Map<string, D2Node>(shapes.map(s => [s.id, s]));
    const containerIds = detectContainerNodes(shapes);

    // Generate Draw.io cells
    const { vertexCells, nodeIdMap, nextCellId } = buildVertexCells(
        shapes,
        finalConfig,
        containerIds,
        2 // Start cell IDs at 2 (0 and 1 are reserved for root cells)
    );

    const edgeCells = buildEdgeCells(
        edges,
        nodeById,
        nodeIdMap,
        isERD,
        isClassDiagram,
        nextCellId
    );

    // Build final XML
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
