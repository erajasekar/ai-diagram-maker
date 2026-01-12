'use client';

import type {
    IntermediateDiagramModel,
    DiagramNode,
    DiagramEdge,
    DiagramGeometry,
    DiagramStyle,
    DiagramSize,
} from '@/types/drawio-export';
import {
    DEFAULT_NODE_SIZE,
    LAYOUT_CONSTANTS,
    DEFAULT_COLOR_PALETTE,
} from '@/lib/constants/drawio-constants';

/**
 * Parse SVG element to extract position and size
 */
function extractGeometryFromSvgElement(element: Element): DiagramGeometry {
    const x = parseFloat(element.getAttribute('x') || '0');
    const y = parseFloat(element.getAttribute('y') || '0');
    const width = parseFloat(element.getAttribute('width') || String(DEFAULT_NODE_SIZE.width));
    const height = parseFloat(element.getAttribute('height') || String(DEFAULT_NODE_SIZE.height));

    return { x, y, width, height };
}

/**
 * Parse SVG style attribute or inline styles
 */
function extractStyleFromSvgElement(element: Element): DiagramStyle {
    const style: DiagramStyle = {};

    const styleAttr = element.getAttribute('style');
    if (styleAttr) {
        const styleParts = styleAttr.split(';');
        styleParts.forEach(part => {
            const [key, value] = part.split(':').map(s => s.trim());
            if (key && value) {
                if (key === 'fill') style.fill = value;
                if (key === 'stroke') style.stroke = value;
                if (key === 'stroke-width') style.strokeWidth = parseFloat(value);
                if (key === 'opacity') style.opacity = parseFloat(value);
            }
        });
    }

    // Check individual attributes
    const fill = element.getAttribute('fill');
    const stroke = element.getAttribute('stroke');
    const strokeWidth = element.getAttribute('stroke-width');

    if (fill && fill !== 'none') style.fill = fill;
    if (stroke && stroke !== 'none') style.stroke = stroke;
    if (strokeWidth) style.strokeWidth = parseFloat(strokeWidth);

    return style;
}

/**
 * Extract text content from SVG text elements
 */
function extractTextFromSvgGroup(group: Element): string {
    const textElements = group.querySelectorAll('text, tspan');
    const textParts: string[] = [];

    textElements.forEach(el => {
        const text = el.textContent?.trim();
        if (text) textParts.push(text);
    });

    return textParts.join(' ');
}

/**
 * Detect if an SVG element represents a node (shape with text)
 */
function isSvgNode(element: Element): boolean {
    const tagName = element.tagName.toLowerCase();

    // Check if it's a shape element
    if (['rect', 'circle', 'ellipse', 'polygon', 'path'].includes(tagName)) {
        return true;
    }

    // Check if it's a group containing shapes and text
    if (tagName === 'g') {
        const hasShape = element.querySelector('rect, circle, ellipse, polygon, path') !== null;
        const hasText = element.querySelector('text') !== null;
        return hasShape && hasText;
    }

    return false;
}

/**
 * Detect if an SVG element represents an edge (line or path between elements)
 */
function isSvgEdge(element: Element): boolean {
    const tagName = element.tagName.toLowerCase();

    if (tagName === 'line' || tagName === 'polyline') {
        return true;
    }

    if (tagName === 'path') {
        const d = element.getAttribute('d') || '';
        // Simple heuristic: paths with M and L commands are likely edges
        return d.includes('M') && d.includes('L');
    }

    return false;
}

/**
 * Parse SVG content to extract diagram structure
 */
export function parseSvgToIntermediateModel(svgContent: string): IntermediateDiagramModel {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgContent, 'image/svg+xml');
    const svgElement = doc.querySelector('svg');

    if (!svgElement) {
        throw new Error('Invalid SVG content - no SVG element found');
    }

    // Extract canvas size
    const canvasSize: DiagramSize = {
        width: parseFloat(svgElement.getAttribute('width') || '800'),
        height: parseFloat(svgElement.getAttribute('height') || '600'),
    };

    const nodes: DiagramNode[] = [];
    const edges: DiagramEdge[] = [];

    let nodeIdCounter = 1;
    let edgeIdCounter = 1;
    const nodeIdMap = new Map<string, string>();

    // First pass: Extract nodes
    const allElements = svgElement.querySelectorAll('*');

    allElements.forEach((element) => {
        if (isSvgNode(element)) {
            const geometry = extractGeometryFromSvgElement(element);
            const style = extractStyleFromSvgElement(element);
            const label = extractTextFromSvgGroup(element);

            const nodeId = `node-${nodeIdCounter++}`;

            // Assign color from palette if no fill specified
            if (!style.fill) {
                const colorIndex = (nodeIdCounter - 2) % DEFAULT_COLOR_PALETTE.length;
                const color = DEFAULT_COLOR_PALETTE[colorIndex];
                style.fill = color.fill;
                style.stroke = color.stroke;
            }

            nodes.push({
                id: nodeId,
                label: label || `Node ${nodeIdCounter - 1}`,
                geometry,
                style,
            });

            // Map position to node ID for edge detection
            const posKey = `${Math.round(geometry.x)},${Math.round(geometry.y)}`;
            nodeIdMap.set(posKey, nodeId);
        }
    });

    // Second pass: Extract edges
    allElements.forEach((element) => {
        if (isSvgEdge(element)) {
            const style = extractStyleFromSvgElement(element);
            const edgeId = `edge-${edgeIdCounter++}`;

            // Try to detect source and target from coordinates
            // This is a simplified approach - in reality, D2's SVG may have more complex edge representations
            let sourceId = nodes[0]?.id || '';
            let targetId = nodes[1]?.id || '';

            // If we have at least 2 nodes, connect them
            if (nodes.length >= 2 && edgeIdCounter - 1 <= nodes.length - 1) {
                const idx = (edgeIdCounter - 2) % (nodes.length - 1);
                sourceId = nodes[idx].id;
                targetId = nodes[idx + 1].id;
            }

            edges.push({
                id: edgeId,
                source: sourceId,
                target: targetId,
                label: '',
                style,
            });
        }
    });

    return {
        nodes,
        edges,
        canvasSize,
    };
}

/**
 * Fallback: Generate basic layout if SVG parsing produces no nodes
 * This creates a simple grid layout from D2 code analysis
 */
export function generateFallbackLayout(nodeCount: number, canvasWidth = 800, canvasHeight = 600): DiagramNode[] {
    const nodes: DiagramNode[] = [];
    const cols = Math.ceil(Math.sqrt(nodeCount));
    const rows = Math.ceil(nodeCount / cols);

    const cellWidth = (canvasWidth - LAYOUT_CONSTANTS.padding * 2) / cols;
    const cellHeight = (canvasHeight - LAYOUT_CONSTANTS.padding * 2) / rows;

    for (let i = 0; i < nodeCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);

        const x = LAYOUT_CONSTANTS.padding + col * cellWidth + (cellWidth - DEFAULT_NODE_SIZE.width) / 2;
        const y = LAYOUT_CONSTANTS.padding + row * cellHeight + (cellHeight - DEFAULT_NODE_SIZE.height) / 2;

        const colorIndex = i % DEFAULT_COLOR_PALETTE.length;
        const color = DEFAULT_COLOR_PALETTE[colorIndex];

        nodes.push({
            id: `node-${i + 1}`,
            label: `Node ${i + 1}`,
            geometry: {
                x,
                y,
                width: DEFAULT_NODE_SIZE.width,
                height: DEFAULT_NODE_SIZE.height,
            },
            style: {
                fill: color.fill,
                stroke: color.stroke,
            },
        });
    }

    return nodes;
}
