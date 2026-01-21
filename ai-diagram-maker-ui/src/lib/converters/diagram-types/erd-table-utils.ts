/**
 * ERD (Entity-Relationship Diagram) table utilities
 * Handles SQL table rendering with fields and constraints
 */

import type { D2Node } from '@/types/drawio';
import {
    escapeXml,
    ERD_TABLE_CONSTANTS,
    DRAWIO_COLORS,
    DRAWIO_FONT_SIZES,
} from '@/lib/constants/drawio-constants';

/**
 * Type definition for table field
 */
export type TableField = { name: string; type: string; constraint?: string };

/**
 * Column data extractor - extracts field information from D2 column data
 */
class ColumnDataExtractor {
    /**
     * Extract a single field from D2 column data
     */
    public extract(col: any): TableField | null {
        if (!col || !col.name) return null;

        return {
            name: this.extractName(col),
            type: this.extractType(col),
            constraint: this.extractConstraint(col)
        };
    }

    private extractName(col: any): string {
        if (typeof col.name === 'string') {
            return col.name;
        }
        if (col.name && typeof col.name === 'object') {
            return col.name.label || col.name.value || col.name.id || String(col.name);
        }
        return 'field';
    }

    private extractType(col: any): string {
        if (typeof col.type === 'string') {
            return col.type;
        }
        if (col.type && typeof col.type === 'object') {
            return col.type.label || col.type.value || col.type.id || String(col.type);
        }
        return 'text';
    }

    private extractConstraint(col: any): string | undefined {
        const rawConstraint = col.constraint || col.name?.constraint;

        if (typeof rawConstraint === 'string') {
            return rawConstraint;
        }
        if (rawConstraint && typeof rawConstraint === 'object') {
            return rawConstraint.label || rawConstraint.value || String(rawConstraint);
        }
        return undefined;
    }
}

/**
 * Table field parser - parses table fields from D2 nodes
 */
export class TableFieldParser {
    private readonly columnExtractor: ColumnDataExtractor;

    constructor() {
        this.columnExtractor = new ColumnDataExtractor();
    }

    /**
     * Parse table fields from D2 node (sql_table)
     */
    public parse(node: D2Node): TableField[] {
        const fields: TableField[] = [];

        // Try parsing from columns first (D2 sql_table format)
        if (node.columns && Array.isArray(node.columns)) {
            this.parseFromColumns(node.columns, fields);
        }

        // Fallback to fields array
        if (fields.length === 0 && node.fields) {
            fields.push(...node.fields);
        }

        return fields;
    }

    private parseFromColumns(columns: any[], fields: TableField[]): void {
        columns.forEach((col: any) => {
            const field = this.columnExtractor.extract(col);
            if (field) {
                fields.push(field);
            }
        });
    }
}

/**
 * Field label formatter - formats field labels with constraints
 */
class FieldLabelFormatter {
    /**
     * Format field label with constraint annotations (PK, FK, UNQ)
     */
    public format(field: TableField): string {
        let label = `${field.name}: ${field.type}`;

        if (field.constraint && typeof field.constraint === 'string') {
            label = this.addConstraintSuffix(label, field);
        }

        return label;
    }

    private addConstraintSuffix(label: string, field: TableField): string {
        const constraint = field.constraint!.toLowerCase();

        if (constraint.includes('primary')) {
            return label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'PK';
        }

        if (constraint.includes('foreign')) {
            return this.formatForeignKey(label, field);
        }

        if (constraint.includes('unique')) {
            return `${field.name}: ${field.type} [unique]`.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'UNQ';
        }

        return label;
    }

    private formatForeignKey(label: string, field: TableField): string {
        const fkMatch = field.type.match(/\[FK → ([^\]]+)\]/);
        if (fkMatch) {
            const fkLabel = `${field.name}: int [FK → ${fkMatch[1]}]`;
            return fkLabel.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
        }
        return label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
    }
}

/**
 * Table color determiner - determines fill colors for table rows
 */
class TableColorDeterminer {
    /**
     * Determine row fill color based on stroke color
     */
    public determineRowFillColor(strokeColor: string): string {
        const strokeColorLower = strokeColor.toLowerCase();
        const isDefaultStroke = this.isDefaultStrokeColor(strokeColorLower);

        return (strokeColor && !isDefaultStroke) ? strokeColor : DRAWIO_COLORS.white;
    }

    private isDefaultStrokeColor(strokeColor: string): boolean {
        return strokeColor === ERD_TABLE_CONSTANTS.defaultFillColor.toLowerCase()
            || strokeColor === DRAWIO_COLORS.lightGray.toLowerCase();
    }
}

/**
 * Parent table cell builder - creates swimlane parent cells for ERD tables
 */
class ParentTableCellBuilder {
    /**
     * Create parent swimlane cell for ERD table
     */
    public build(
        tableName: string,
        parentCellId: string,
        x: number,
        y: number,
        width: number,
        totalHeight: number,
        headerHeight: number,
        fillColor: string,
        strokeColor: string,
        headerTextColor: string
    ): string {
        const tableStyle = this.buildTableStyle(headerHeight, fillColor, strokeColor, headerTextColor);
        const escapedTableName = escapeXml(tableName);

        return `        <mxCell id="${parentCellId}" value="${escapedTableName}" style="${tableStyle}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${totalHeight}" as="geometry"/>
        </mxCell>`;
    }

    private buildTableStyle(
        headerHeight: number,
        fillColor: string,
        strokeColor: string,
        headerTextColor: string
    ): string {
        return `swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=${headerHeight};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;fillColor=${fillColor};strokeColor=${strokeColor};fontColor=${headerTextColor};fontSize=${DRAWIO_FONT_SIZES.tableHeader};`;
    }
}

/**
 * Field table cell builder - creates child field cells for ERD tables
 */
class FieldTableCellBuilder {
    private readonly labelFormatter: FieldLabelFormatter;

    constructor() {
        this.labelFormatter = new FieldLabelFormatter();
    }

    /**
     * Create child field cells for ERD table
     */
    public build(
        fields: TableField[],
        parentCellId: string,
        startCellId: number,
        headerHeight: number,
        rowHeight: number,
        width: number,
        rowFillColor: string,
        fieldTextColor: string
    ): string[] {
        const cells: string[] = [];
        let currentCellId = startCellId;
        let currentY = headerHeight;

        fields.forEach((field) => {
            const cell = this.buildFieldCell(
                field,
                String(currentCellId++),
                parentCellId,
                currentY,
                width,
                rowHeight,
                rowFillColor,
                fieldTextColor
            );
            cells.push(cell);
            currentY += rowHeight;
        });

        return cells;
    }

    private buildFieldCell(
        field: TableField,
        fieldCellId: string,
        parentCellId: string,
        y: number,
        width: number,
        height: number,
        rowFillColor: string,
        fieldTextColor: string
    ): string {
        const fieldLabel = this.labelFormatter.format(field);
        const escapedLabel = escapeXml(fieldLabel);
        const fieldStyle = this.buildFieldStyle(rowFillColor, fieldTextColor);

        return `        <mxCell id="${fieldCellId}" value="${escapedLabel}" style="${fieldStyle}" vertex="1" parent="${parentCellId}">
          <mxGeometry y="${y}" width="${width}" height="${height}" as="geometry"/>
        </mxCell>`;
    }

    private buildFieldStyle(rowFillColor: string, fieldTextColor: string): string {
        return `text;strokeColor=${ERD_TABLE_CONSTANTS.rowStrokeColor};fillColor=${rowFillColor};align=left;verticalAlign=middle;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingRight=${ERD_TABLE_CONSTANTS.spacingRight};overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontColor=${fieldTextColor};fontSize=${DRAWIO_FONT_SIZES.tableField};`;
    }
}

/**
 * Table cell factory - creates complete ERD table cells
 */
export class TableCellFactory {
    private readonly fieldParser: TableFieldParser;
    private readonly colorDeterminer: TableColorDeterminer;
    private readonly parentCellBuilder: ParentTableCellBuilder;
    private readonly fieldCellBuilder: FieldTableCellBuilder;

    constructor() {
        this.fieldParser = new TableFieldParser();
        this.colorDeterminer = new TableColorDeterminer();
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
        const position = this.extractPosition(node);
        const fields = this.fieldParser.parse(node);
        const dimensions = this.calculateDimensions(fields.length);
        const colors = this.determineColors(node);

        const parentCell = this.parentCellBuilder.build(
            node.label || node.id,
            parentCellId,
            position.x,
            position.y,
            position.width,
            dimensions.totalHeight,
            dimensions.headerHeight,
            colors.fillColor,
            colors.strokeColor,
            colors.headerTextColor
        );

        const fieldCells = this.fieldCellBuilder.build(
            fields,
            parentCellId,
            startCellId,
            dimensions.headerHeight,
            dimensions.rowHeight,
            position.width,
            colors.rowFillColor,
            colors.fieldTextColor
        );

        return [parentCell, ...fieldCells];
    }

    private extractPosition(node: D2Node) {
        return {
            x: node.position?.x ?? 0,
            y: node.position?.y ?? 0,
            width: node.width ?? ERD_TABLE_CONSTANTS.defaultWidth,
        };
    }

    private calculateDimensions(fieldCount: number) {
        const rowHeight = ERD_TABLE_CONSTANTS.rowHeight;
        const headerHeight = ERD_TABLE_CONSTANTS.headerHeight;
        const totalHeight = headerHeight + (fieldCount * rowHeight);

        return { rowHeight, headerHeight, totalHeight };
    }

    private determineColors(node: D2Node) {
        const fillColor = node.style?.fill || ERD_TABLE_CONSTANTS.defaultFillColor;
        const strokeColor = node.style?.stroke || ERD_TABLE_CONSTANTS.defaultStrokeColor;
        const rowFillColor = this.colorDeterminer.determineRowFillColor(strokeColor);

        // D2 ERD table color logic
        return {
            fillColor,
            strokeColor,
            rowFillColor,
            headerTextColor: strokeColor,
            fieldTextColor: fillColor,
        };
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
