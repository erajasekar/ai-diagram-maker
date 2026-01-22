/**
 * ERD (Entity-Relationship Diagram) table utilities
 * Handles SQL table rendering with fields and constraints
 */

import type { D2Node } from '@/types/drawio';
import {
    escapeXml,
    ERD_TABLE_CONSTANTS,
    ERD_TABLE_WIDTH_CONSTANTS,
    DRAWIO_FONT_SIZES,
} from '@/lib/constants/drawio-constants';
import { TableFieldParser, type TableField } from './erd-table/field-parser';
import { FieldLabelFormatter } from './erd-table/field-formatter';
import { ErdTableColorSchemeProvider } from './erd-table/color-scheme';

/**
 * Re-export for backward compatibility
 */
export type { TableField } from './erd-table/field-parser';
export { TableFieldParser } from './erd-table/field-parser';
export { FieldLabelFormatter } from './erd-table/field-formatter';

/**
 * Parent table cell builder - creates swimlane parent cells for ERD tables
 * Improved with better parameter grouping and method organization
 */
class ParentTableCellBuilder {
    /**
     * Create parent swimlane cell for ERD table
     */
    public build(
        cellId: string,
        tableName: string,
        geometry: { x: number; y: number; width: number; height: number },
        styling: { fillColor: string; strokeColor: string; headerTextColor: string; headerHeight: number }
    ): string {
        const tableStyle = this.buildTableStyle(styling);
        const escapedTableName = escapeXml(tableName);

        return this.buildCellXml(cellId, escapedTableName, tableStyle, geometry);
    }

    /**
     * Build style string for table swimlane
     */
    private buildTableStyle(styling: { fillColor: string; strokeColor: string; headerTextColor: string; headerHeight: number }): string {
        return `swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=${styling.headerHeight};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;fillColor=${styling.fillColor};strokeColor=${styling.strokeColor};fontColor=${styling.headerTextColor};fontSize=${DRAWIO_FONT_SIZES.tableHeader};`;
    }

    /**
     * Build XML for cell
     */
    private buildCellXml(
        cellId: string,
        escapedTableName: string,
        tableStyle: string,
        geometry: { x: number; y: number; width: number; height: number }
    ): string {
        return `
            <mxCell id="${cellId}" value="${escapedTableName}" style="${tableStyle}" vertex="1" parent="1">
                <mxGeometry x="${geometry.x}" y="${geometry.y}" width="${geometry.width}" height="${geometry.height}" as="geometry"/>
            </mxCell>
        `;
    }
}

function clampNumber(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function computeTableWidth(node: D2Node, fields: TableField[], labelFormatter: FieldLabelFormatter): number {
    const { charWidth, padding, minWidth, maxWidth, minChars } = ERD_TABLE_WIDTH_CONSTANTS;

    const headerLen = (node.label || node.id).length;
    const maxFieldLen = fields.reduce((max, f) => {
        const formatted = labelFormatter
            .format(f)
            // The formatter pads labels with spaces to align PK/FK/UNQ visually.
            // That padding should NOT be used to compute table width.
            .replace(/\s+(PK|FK|UNQ)$/, ' $1');
        return Math.max(max, formatted.length);
    }, 0);

    const maxChars = Math.max(headerLen, maxFieldLen, minChars);
    return clampNumber(Math.ceil(maxChars * charWidth + padding), minWidth, maxWidth);
}

/**
 * Field table cell builder - creates child field cells for ERD tables
 * Improved with better parameter grouping and single responsibility
 */
class FieldTableCellBuilder {
    private readonly labelFormatter: FieldLabelFormatter;

    constructor() {
        this.labelFormatter = new FieldLabelFormatter();
    }

    public getLabelFormatter(): FieldLabelFormatter {
        return this.labelFormatter;
    }

    /**
     * Create child field cells for ERD table
     */
    public build(
        fields: TableField[],
        parentCellId: string,
        startCellId: number,
        layout: { headerHeight: number; rowHeight: number; width: number },
        styling: { rowFillColor: string; fieldTextColor: string }
    ): string[] {
        const cells: string[] = [];
        let currentCellId = startCellId;
        let currentY = layout.headerHeight;

        fields.forEach((field) => {
            const cell = this.buildFieldCell(
                field,
                String(currentCellId++),
                parentCellId,
                currentY,
                layout,
                styling
            );
            cells.push(cell);
            currentY += layout.rowHeight;
        });

        return cells;
    }

    /**
     * Build a single field cell
     */
    private buildFieldCell(
        field: TableField,
        fieldCellId: string,
        parentCellId: string,
        y: number,
        layout: { rowHeight: number; width: number },
        styling: { rowFillColor: string; fieldTextColor: string }
    ): string {
        const fieldLabel = this.labelFormatter.format(field);
        const escapedLabel = escapeXml(fieldLabel);
        const fieldStyle = this.buildFieldStyle(styling);

        return `        <mxCell id="${fieldCellId}" value="${escapedLabel}" style="${fieldStyle}" vertex="1" parent="${parentCellId}">
          <mxGeometry y="${y}" width="${layout.width}" height="${layout.rowHeight}" as="geometry"/>
        </mxCell>`;
    }

    /**
     * Build style string for field cell
     */
    private buildFieldStyle(styling: { rowFillColor: string; fieldTextColor: string }): string {
        return `text;strokeColor=${ERD_TABLE_CONSTANTS.rowStrokeColor};fillColor=${styling.rowFillColor};align=left;verticalAlign=middle;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingRight=${ERD_TABLE_CONSTANTS.spacingRight};overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontColor=${styling.fieldTextColor};fontSize=${DRAWIO_FONT_SIZES.tableField};`;
    }
}

/**
 * Table cell factory - creates complete ERD table cells
 * Orchestrates field parsing, color determination, and cell building
 */
export class TableCellFactory {
    private readonly fieldParser: TableFieldParser;
    private readonly colorSchemeProvider: ErdTableColorSchemeProvider;
    private readonly parentCellBuilder: ParentTableCellBuilder;
    private readonly fieldCellBuilder: FieldTableCellBuilder;

    constructor() {
        this.fieldParser = new TableFieldParser();
        this.colorSchemeProvider = new ErdTableColorSchemeProvider();
        this.parentCellBuilder = new ParentTableCellBuilder();
        this.fieldCellBuilder = new FieldTableCellBuilder();
    }

    /**
     * Create ERD table cells (swimlane parent + field children)
     */
    public create(
        node: D2Node,
        parentCellId: string,
        startCellId: number
    ): string[] {
        const fields = this.fieldParser.parse(node);
        const position = this.extractPosition(node);
        const dimensions = this.calculateDimensions(fields.length);
        const colors = this.colorSchemeProvider.getColorScheme(node.style?.fill, node.style?.stroke);

        const computedWidth = computeTableWidth(node, fields, this.fieldCellBuilder.getLabelFormatter());
        const width = computedWidth;

        // Build parent cell
        const parentCell = this.parentCellBuilder.build(
            parentCellId,
            node.label || node.id,
            {
                x: position.x,
                y: position.y,
                width,
                height: dimensions.totalHeight,
            },
            {
                fillColor: colors.fillColor,
                strokeColor: colors.strokeColor,
                headerTextColor: colors.headerTextColor,
                headerHeight: dimensions.headerHeight,
            }
        );

        // Build field cells
        const fieldCells = this.fieldCellBuilder.build(
            fields,
            parentCellId,
            startCellId,
            {
                headerHeight: dimensions.headerHeight,
                rowHeight: dimensions.rowHeight,
                width,
            },
            {
                rowFillColor: colors.rowFillColor,
                fieldTextColor: colors.fieldTextColor,
            }
        );

        return [parentCell, ...fieldCells];
    }

    /**
     * Extract position from node
     */
    private extractPosition(node: D2Node) {
        return {
            x: node.position?.x ?? 0,
            y: node.position?.y ?? 0,
            width: node.width ?? ERD_TABLE_CONSTANTS.defaultWidth,
        };
    }

    /**
     * Calculate dimensions based on field count
     */
    private calculateDimensions(fieldCount: number) {
        const rowHeight = ERD_TABLE_CONSTANTS.rowHeight;
        const headerHeight = ERD_TABLE_CONSTANTS.headerHeight;
        const totalHeight = headerHeight + (fieldCount * rowHeight);

        return { rowHeight, headerHeight, totalHeight };
    }
}

// ========================================
// Legacy function exports for backward compatibility
// ========================================

/**
 * @deprecated Use TableFieldParser class instead
 */
export function parseTableFields(node: D2Node): TableField[] {
    const parser = new TableFieldParser();
    return parser.parse(node);
}

/**
 * @deprecated Use FieldLabelFormatter class instead
 */
export function formatFieldLabel(field: TableField): string {
    const formatter = new FieldLabelFormatter();
    return formatter.format(field);
}

/**
 * @deprecated Use TableCellFactory class instead
 */
export function createTableCells(
    node: D2Node,
    parentCellId: string,
    startCellId: number
): string[] {
    const factory = new TableCellFactory();
    return factory.create(node, parentCellId, startCellId);
}
