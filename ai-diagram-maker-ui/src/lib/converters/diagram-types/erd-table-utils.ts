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
 * Extract a single field from D2 column data
 */
function extractFieldFromColumn(col: any): { name: string; type: string; constraint?: string } | null {
    if (!col || !col.name) return null;

    // Extract name - handle both string and object formats
    let nameValue: string;
    if (typeof col.name === 'string') {
        nameValue = col.name;
    } else if (col.name && typeof col.name === 'object') {
        nameValue = col.name.label || col.name.value || col.name.id || String(col.name);
    } else {
        nameValue = 'field';
    }

    // Extract type - handle both string and object formats
    let typeValue: string;
    if (typeof col.type === 'string') {
        typeValue = col.type;
    } else if (col.type && typeof col.type === 'object') {
        typeValue = col.type.label || col.type.value || col.type.id || String(col.type);
    } else {
        typeValue = 'text';
    }

    // Extract constraint value - handle both string and object formats
    let constraintValue: string | undefined;
    const rawConstraint = col.constraint || col.name?.constraint;

    if (typeof rawConstraint === 'string') {
        constraintValue = rawConstraint;
    } else if (rawConstraint && typeof rawConstraint === 'object') {
        constraintValue = rawConstraint.label || rawConstraint.value || String(rawConstraint);
    }

    return {
        name: nameValue,
        type: typeValue,
        constraint: constraintValue
    };
}

/**
 * Parse table fields from D2 node (sql_table)
 */
export function parseTableFields(node: D2Node): Array<{ name: string; type: string; constraint?: string }> {
    const fields: Array<{ name: string; type: string; constraint?: string }> = [];

    // Try parsing from columns first (D2 sql_table format)
    if (node.columns && Array.isArray(node.columns)) {
        node.columns.forEach((col: any) => {
            const field = extractFieldFromColumn(col);
            if (field) {
                fields.push(field);
            }
        });
    }

    // Fallback to fields array
    if (fields.length === 0 && node.fields) {
        fields.push(...node.fields);
    }

    return fields;
}

/**
 * Format field label with constraint annotations (PK, FK, UNQ)
 */
export function formatFieldLabel(field: { name: string; type: string; constraint?: string }): string {
    let label = `${field.name}: ${field.type}`;

    // Add constraint suffix
    if (field.constraint && typeof field.constraint === 'string') {
        const constraint = field.constraint.toLowerCase();
        if (constraint.includes('primary')) {
            // Pad to align PK at the end
            label = label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'PK';
        } else if (constraint.includes('foreign')) {
            // Show FK reference if available
            const fkMatch = field.type.match(/\[FK → ([^\]]+)\]/);
            if (fkMatch) {
                label = `${field.name}: int [FK → ${fkMatch[1]}]`;
                label = label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
            } else {
                label = label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
            }
        } else if (constraint.includes('unique')) {
            label = `${field.name}: ${field.type} [unique]`;
            label = label.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'UNQ';
        }
    }

    return label;
}

/**
 * Determine row fill color based on stroke color
 */
function determineRowFillColor(strokeColor: string): string {
    const strokeColorLower = strokeColor.toLowerCase();
    const isDefaultStroke = strokeColorLower === ERD_TABLE_CONSTANTS.defaultFillColor.toLowerCase()
        || strokeColorLower === DRAWIO_COLORS.lightGray.toLowerCase();

    return (strokeColor && !isDefaultStroke) ? strokeColor : DRAWIO_COLORS.white;
}

/**
 * Create parent swimlane cell for ERD table
 */
function createTableParentCell(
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
    const tableStyle = `swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=${headerHeight};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;fillColor=${fillColor};strokeColor=${strokeColor};fontColor=${headerTextColor};fontSize=${DRAWIO_FONT_SIZES.tableHeader};`;

    return `        <mxCell id="${parentCellId}" value="${escapeXml(tableName)}" style="${tableStyle}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${totalHeight}" as="geometry"/>
        </mxCell>`;
}

/**
 * Create child field cells for ERD table
 */
function createTableFieldCells(
    fields: Array<{ name: string; type: string; constraint?: string }>,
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
        const fieldCellId = String(currentCellId++);
        const fieldLabel = formatFieldLabel(field);
        const fieldStyle = `text;strokeColor=${ERD_TABLE_CONSTANTS.rowStrokeColor};fillColor=${rowFillColor};align=left;verticalAlign=middle;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingRight=${ERD_TABLE_CONSTANTS.spacingRight};overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontColor=${fieldTextColor};fontSize=${DRAWIO_FONT_SIZES.tableField};`;

        cells.push(`        <mxCell id="${fieldCellId}" value="${escapeXml(fieldLabel)}" style="${fieldStyle}" vertex="1" parent="${parentCellId}">
          <mxGeometry y="${currentY}" width="${width}" height="${rowHeight}" as="geometry"/>
        </mxCell>`);

        currentY += rowHeight;
    });

    return cells;
}

/**
 * Create ERD table cells (swimlane parent + field children)
 */
export function createTableCells(
    node: D2Node,
    parentCellId: string,
    startCellId: number
): string[] {
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? ERD_TABLE_CONSTANTS.defaultWidth;

    const fields = parseTableFields(node);
    const rowHeight = ERD_TABLE_CONSTANTS.rowHeight;
    const headerHeight = ERD_TABLE_CONSTANTS.headerHeight;
    const totalHeight = headerHeight + (fields.length * rowHeight);

    const fillColor = node.style?.fill || ERD_TABLE_CONSTANTS.defaultFillColor;
    const strokeColor = node.style?.stroke || ERD_TABLE_CONSTANTS.defaultStrokeColor;
    const rowFillColor = determineRowFillColor(strokeColor);

    // D2 ERD table color logic
    const headerTextColor = strokeColor;
    const fieldTextColor = fillColor;

    const tableName = node.label || node.id;
    const parentCell = createTableParentCell(
        tableName,
        parentCellId,
        x,
        y,
        width,
        totalHeight,
        headerHeight,
        fillColor,
        strokeColor,
        headerTextColor
    );

    const fieldCells = createTableFieldCells(
        fields,
        parentCellId,
        startCellId,
        headerHeight,
        rowHeight,
        width,
        rowFillColor,
        fieldTextColor
    );

    return [parentCell, ...fieldCells];
}
