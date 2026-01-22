/**
 * Lightweight XML element builders for Draw.io mxGraph format
 * Zero dependencies, type-safe, and easy to maintain
 */

import { escapeXml } from '@/lib/constants/drawio-constants';

/**
 * Base XML element builder with fluent API
 */
class XmlElement {
    private attributes: Record<string, string | number> = {};
    private children: string[] = [];
    private tagName: string;
    private indentLevel: number;

    constructor(tagName: string, indentLevel: number = 2) {
        this.tagName = tagName;
        this.indentLevel = indentLevel;
    }

    attr(name: string, value: string | number | boolean | undefined | null): this {
        if (value !== undefined && value !== null) {
            this.attributes[name] = String(value);
        }
        return this;
    }

    child(xml: string): this {
        if (xml) {
            this.children.push(xml);
        }
        return this;
    }

    build(): string {
        const indent = '  '.repeat(this.indentLevel);
        const attrs = Object.entries(this.attributes)
            .map(([key, value]) => `${key}="${this.escapeAttributeValue(String(value))}"`)
            .join(' ');

        if (this.children.length === 0) {
            return `${indent}<${this.tagName} ${attrs}/>`;
        }

        const childrenXml = this.children.join('\n');
        return `${indent}<${this.tagName} ${attrs}>\n${childrenXml}\n${indent}</${this.tagName}>`;
    }

    /**
     * Escape special characters for XML attribute values
     */
    private escapeAttributeValue(value: string): string {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
}

// ============================================================================
// GEOMETRY BUILDERS
// ============================================================================

/**
 * Builder for mxGeometry elements
 */
export class MxGeometry {
    private readonly element: XmlElement;
    private points: Array<{ x: number; y: number; type?: string }> = [];

    constructor(indentLevel: number = 3) {
        this.element = new XmlElement('mxGeometry', indentLevel);
    }

    /**
     * Set absolute positioning (for vertices)
     */
    absolute(x: number, y: number, width: number, height: number): this {
        this.element
            .attr('x', x)
            .attr('y', y)
            .attr('width', width)
            .attr('height', height)
            .attr('as', 'geometry');
        return this;
    }

    /**
     * Set relative positioning (for edges)
     */
    relative(): this {
        this.element.attr('relative', '1').attr('as', 'geometry');
        return this;
    }

    /**
     * Set width and height (for edge geometry)
     */
    size(width: number, height: number): this {
        this.element.attr('width', width).attr('height', height);
        return this;
    }

    /**
     * Set width (for edge geometry)
     */
    width(width: number): this {
        this.element.attr('width', width);
        return this;
    }

    /**
     * Set height (for edge geometry)
     */
    height(height: number): this {
        this.element.attr('height', height);
        return this;
    }

    /**
     * Add source point for edges
     */
    sourcePoint(x: number, y: number): this {
        this.points.push({ x, y, type: 'sourcePoint' });
        return this;
    }

    /**
     * Add target point for edges
     */
    targetPoint(x: number, y: number): this {
        this.points.push({ x, y, type: 'targetPoint' });
        return this;
    }

    /**
     * Add waypoint for edges
     */
    waypoint(x: number, y: number): this {
        this.points.push({ x, y });
        return this;
    }

    /**
     * Add multiple waypoints
     */
    waypoints(points: Array<{ x: number; y: number }>): this {
        points.forEach((p) => this.waypoint(p.x, p.y));
        return this;
    }

    build(): string {
        if (this.points.length > 0) {
            const waypointsArray = this.buildPointsArray();
            this.element.child(waypointsArray);
        }
        return this.element.build();
    }

    private buildPointsArray(): string {
        const waypoints = this.points.filter((p) => !p.type);
        const sourcePoint = this.points.find((p) => p.type === 'sourcePoint');
        const targetPoint = this.points.find((p) => p.type === 'targetPoint');

        let result = '';

        // Add waypoints array if present
        if (waypoints.length > 0) {
            const pointsXml = waypoints
                .map((p) => `              <mxPoint x="${p.x}" y="${p.y}"/>`)
                .join('\n');
            result += `            <Array as="points">\n${pointsXml}\n            </Array>\n`;
        }

        // Add source and target points
        if (sourcePoint) {
            result += `            <mxPoint x="${sourcePoint.x}" y="${sourcePoint.y}" as="sourcePoint"/>\n`;
        }
        if (targetPoint) {
            result += `            <mxPoint x="${targetPoint.x}" y="${targetPoint.y}" as="targetPoint"/>`;
        }

        return result.trimEnd();
    }
}

// ============================================================================
// CELL BUILDERS
// ============================================================================

/**
 * Builder for mxCell vertex elements
 */
export class MxCellVertex {
    private readonly element: XmlElement;
    private geometry?: MxGeometry;

    constructor(indentLevel: number = 2) {
        this.element = new XmlElement('mxCell', indentLevel);
        this.element.attr('vertex', '1').attr('parent', '1');
    }

    id(id: string): this {
        this.element.attr('id', id);
        return this;
    }

    value(value: string): this {
        this.element.attr('value', escapeXml(value));
        return this;
    }

    /**
     * Set raw HTML value without escaping (for Draw.io HTML content)
     */
    rawValue(value: string): this {
        this.element.attr('value', value);
        return this;
    }

    style(style: string): this {
        this.element.attr('style', style);
        return this;
    }

    parent(parentId: string): this {
        this.element.attr('parent', parentId);
        return this;
    }

    withGeometry(x: number, y: number, width: number, height: number): this {
        this.geometry = new MxGeometry().absolute(x, y, width, height);
        return this;
    }

    customGeometry(geometry: MxGeometry): this {
        this.geometry = geometry;
        return this;
    }

    build(): string {
        if (this.geometry) {
            this.element.child(this.geometry.build());
        }
        return this.element.build();
    }
}

/**
 * Builder for mxCell edge elements
 */
export class MxCellEdge {
    private readonly element: XmlElement;
    private geometry?: MxGeometry;

    constructor(indentLevel: number = 2) {
        this.element = new XmlElement('mxCell', indentLevel);
        this.element.attr('edge', '1').attr('parent', '1');
    }

    id(id: string): this {
        this.element.attr('id', id);
        return this;
    }

    value(value: string): this {
        this.element.attr('value', escapeXml(value));
        return this;
    }

    /**
     * Set raw HTML value without escaping (for Draw.io HTML content)
     */
    rawValue(value: string): this {
        this.element.attr('value', value);
        return this;
    }

    style(style: string): this {
        this.element.attr('style', style);
        return this;
    }

    source(sourceId: string): this {
        this.element.attr('source', sourceId);
        return this;
    }

    target(targetId: string): this {
        this.element.attr('target', targetId);
        return this;
    }

    withGeometry(geometry: MxGeometry): this {
        this.geometry = geometry;
        return this;
    }

    build(): string {
        if (this.geometry) {
            this.element.child(this.geometry.build());
        }
        return this.element.build();
    }
}

// ============================================================================
// CONVENIENCE BUILDERS
// ============================================================================

/**
 * Quick builder for simple vertex cells
 */
export function buildVertexCell(
    id: string,
    value: string,
    style: string,
    x: number,
    y: number,
    width: number,
    height: number,
    parent: string = '1'
): string {
    return new MxCellVertex()
        .id(id)
        .value(value)
        .style(style)
        .parent(parent)
        .withGeometry(x, y, width, height)
        .build();
}

/**
 * Quick builder for simple edge cells
 */
export function buildEdgeCell(
    id: string,
    value: string,
    style: string,
    source: string,
    target: string,
    geometry?: MxGeometry
): string {
    const builder = new MxCellEdge().id(id).value(value).style(style).source(source).target(target);

    if (geometry) {
        builder.withGeometry(geometry);
    } else {
        builder.withGeometry(new MxGeometry().relative());
    }

    return builder.build();
}

/**
 * Build root cell (id="0")
 */
export function buildRootCell(): string {
    return '        <mxCell id="0"/>';
}

/**
 * Build default parent cell (id="1", parent="0")
 */
export function buildDefaultParentCell(): string {
    return '        <mxCell id="1" parent="0"/>';
}

/**
 * mxGraphModel builder - wraps cells in root element
 */
export class MxGraphModel {
    private dx: string = '1422';
    private dy: string = '842';
    private grid: string = '1';
    private gridSize: string = '10';
    private pageWidth: string = '850';
    private pageHeight: string = '1100';
    private cells: string = '';

    canvas(dx: string, dy: string, grid: string, gridSize: string, pageWidth: string, pageHeight: string): this {
        this.dx = dx;
        this.dy = dy;
        this.grid = grid;
        this.gridSize = gridSize;
        this.pageWidth = pageWidth;
        this.pageHeight = pageHeight;
        return this;
    }

    withCells(cells: string): this {
        this.cells = cells;
        return this;
    }

    build(): string {
        return `    <mxGraphModel dx="${this.dx}" dy="${this.dy}" grid="${this.grid}" gridSize="${this.gridSize}" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${this.pageWidth}" pageHeight="${this.pageHeight}" math="0" shadow="0">
      <root>
${this.cells}
      </root>
    </mxGraphModel>`;
    }
}

/**
 * diagram builder - wraps mxGraphModel
 */
export class MxDiagram {
    private name: string = 'Page-1';
    private id: string = 'diagram-id';
    private content: string = '';

    diagramName(name: string): this {
        this.name = name;
        return this;
    }

    diagramId(id: string): this {
        this.id = id;
        return this;
    }

    withContent(content: string): this {
        this.content = content;
        return this;
    }

    build(): string {
        return `  <diagram name="${this.name}" id="${this.id}">
${this.content}
  </diagram>`;
    }
}

/**
 * mxfile builder - root document element
 */
export class MxFile {
    private host: string = 'app.diagrams.net';
    private modified: string = new Date().toISOString();
    private agent: string = 'GitHub Copilot';
    private version: string = '21.6.5';
    private content: string = '';
    private xmlHeader: string = '<?xml version="1.0" encoding="UTF-8"?>';

    metadata(host: string, agent: string, version: string): this {
        this.host = host;
        this.agent = agent;
        this.version = version;
        return this;
    }

    timestamp(modified: string): this {
        this.modified = modified;
        return this;
    }

    header(header: string): this {
        this.xmlHeader = header;
        return this;
    }

    withContent(content: string): this {
        this.content = content;
        return this;
    }

    build(): string {
        return `${this.xmlHeader}
<mxfile host="${this.host}" modified="${this.modified}" agent="${this.agent}" version="${this.version}">
${this.content}
</mxfile>`;
    }
}
