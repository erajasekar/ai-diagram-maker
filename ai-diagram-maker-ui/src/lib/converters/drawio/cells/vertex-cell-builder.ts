/**
 * Vertex cell builder for Draw.io
 * Handles creation of all vertex/node types
 */

import type { D2Node, D2ToDrawioConfig } from '@/types/drawio';
import {
    DEFAULT_DRAWIO_CONFIG,
    DRAWIO_SHAPE_STYLES,
    D2_TO_DRAWIO_SHAPE_MAP,
    DRAWIO_COLORS,
    DRAWIO_FONT_SIZES,
    ERD_TABLE_CONSTANTS,
    CONTAINER_CONSTANTS,
    STYLE_FRAGMENTS,
    escapeXml,
    generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { convertMarkdownToHtml, formatTitleLabelToHtml } from '../markdown/markdown-utils';
import { createClassCell } from '../diagram-types/class-diagram-utils';
import { createTableCells } from '../diagram-types/erd-table-utils';
import { isSquareShape } from '../shape-utils';
import type { CellDimensions } from './cell-builder-types';
import { MxCellVertex } from '../xml/xml-elements';

// ============================================================================
// VERTEX CELL FACTORY
// ============================================================================

/**
 * Main entry point for creating vertex cells
 * Delegates to specialized handlers based on shape type
 */
export function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig,
    nextCellId: number,
    isContainer: boolean = false
): string | string[] {
    const shapeType = node.shape || 'rectangle';

    const handler = VertexCellFactory.getHandler(shapeType);
    return handler(node, cellId, config, nextCellId);
}

/**
 * Factory for creating different types of vertex cells
 */
class VertexCellFactory {
    private static handlers: Record<
        string,
        (node: D2Node, cellId: string, config: D2ToDrawioConfig, nextCellId: number) => string | string[]
    > = {
            class: createClassCell,
            text: createTextCell,
            sql_table: VertexCellFactory.handleTableCell,
        };

    static getHandler(shapeType: string) {
        return this.handlers[shapeType] || this.createRegularShapeCell;
    }

    private static handleTableCell(
        node: D2Node,
        cellId: string,
        config: D2ToDrawioConfig,
        nextCellId: number
    ): string | string[] {
        if (node.fields || node.columns) {
            return createTableCells(node, cellId, nextCellId);
        }
        return VertexCellFactory.createRegularShapeCell(node, cellId, config, nextCellId);
    }

    private static createRegularShapeCell(
        node: D2Node,
        cellId: string,
        config: D2ToDrawioConfig,
        _nextCellId: number
    ): string {
        const shapeType = node.shape || 'rectangle';
        const styleBuilder = new VertexStyleBuilder(node, shapeType);
        const dimensions = getDimensions(node, config);
        const label = getNodeLabel(node);
        const isHtml = !!node.markdownContent;

        return buildVertexXml(cellId, label, styleBuilder.build(), dimensions, isHtml);
    }
}

// ============================================================================
// STYLE BUILDER
// ============================================================================

/**
 * Builds styles for vertex cells with proper handling of containers and aspect ratios
 */
export class VertexStyleBuilder {
    private baseStyle: string;
    private node: D2Node;
    private shapeType: string;

    constructor(node: D2Node, shapeType: string) {
        this.node = node;
        this.shapeType = shapeType;
        this.baseStyle = this.getBaseStyle();
    }

    private getBaseStyle(): string {
        const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[this.shapeType] || 'default';
        return DRAWIO_SHAPE_STYLES[drawioStyleKey];
    }

    build(): string {
        let style = generateDrawioStyle(this.baseStyle, this.node.style);

        if (this.shouldFixAspectRatio()) {
            style += STYLE_FRAGMENTS.aspectFixed;
        }

        if (this.isTopLabelContainer()) {
            style = this.applyContainerLabelStyle(style);
        }

        return style;
    }

    private shouldFixAspectRatio(): boolean {
        return isSquareShape(this.node, this.shapeType);
    }

    private isTopLabelContainer(): boolean {
        const isContainerShape = ['rectangle', 'square', ''].includes(this.shapeType || '');
        return this.node.labelPosition === 'OUTSIDE_TOP_CENTER' && isContainerShape;
    }

    private applyContainerLabelStyle(style: string): string {
        return (
            style
                .replace(/align=[^;]*;?/g, '')
                .replace(/verticalAlign=[^;]*;?/g, '')
                .replace(/spacingTop=[^;]*;?/g, '') +
            `${STYLE_FRAGMENTS.alignCenterTop}spacingTop=${CONTAINER_CONSTANTS.labelTopSpacing};`
        );
    }
}

// ============================================================================
// TEXT CELL BUILDER
// ============================================================================

/**
 * Creates a text cell (for title and text nodes)
 */
export function createTextCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const dimensions = getDimensions(node, config);
    const isTitle = node.id === 'title';
    const style = buildTextCellStyle(node, isTitle);
    const label = formatTextLabel(node, isTitle);
    const isHtml = !!node.markdownContent || isTitle;

    return buildVertexXml(cellId, label, style, dimensions, isHtml);
}

function buildTextCellStyle(node: D2Node, isTitle: boolean): string {
    const fillColor = node.style?.fill || DRAWIO_COLORS.lightYellow;
    const strokeColor = node.style?.stroke || DRAWIO_COLORS.darkGray;

    if (isTitle) {
        return `text;html=1;strokeColor=${strokeColor};fillColor=${fillColor};align=center;verticalAlign=middle;whiteSpace=wrap;rounded=0;fontSize=${DRAWIO_FONT_SIZES.title};fontStyle=1;fontColor=${DRAWIO_COLORS.black};`;
    }

    return `rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};align=left;verticalAlign=top;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingTop=${ERD_TABLE_CONSTANTS.spacingLeft};`;
}

function formatTextLabel(node: D2Node, isTitle: boolean): string {
    const content = node.markdownContent || node.label || '';

    if (node.markdownContent) {
        return convertMarkdownToHtml(content);
    }

    if (isTitle) {
        return formatTitleLabelToHtml(content);
    }

    return content;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export function getDimensions(node: D2Node, config: D2ToDrawioConfig): CellDimensions {
    return {
        x: node.position?.x ?? 0,
        y: node.position?.y ?? 0,
        width: node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth),
        height: node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight),
    };
}

export function getNodeLabel(node: D2Node): string {
    if (node.markdownContent) {
        return convertMarkdownToHtml(node.markdownContent);
    }
    return node.label || '';
}

export function buildVertexXml(
    cellId: string,
    label: string,
    style: string,
    dimensions: CellDimensions,
    isHtml: boolean = false
): string {
    const builder = new MxCellVertex()
        .id(cellId)
        .style(style)
        .withGeometry(dimensions.x, dimensions.y, dimensions.width, dimensions.height);

    if (isHtml) {
        builder.rawValue(label);
    } else {
        builder.value(label);
    }

    return builder.build();
}
