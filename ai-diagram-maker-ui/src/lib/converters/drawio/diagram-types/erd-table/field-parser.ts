/**
 * ERD Table Field Parser
 * Extracts and parses field information from D2 table nodes
 */

import type { D2Node } from '@/types/drawio';

/**
 * Represents a table field with name, type, and optional constraint
 */
export interface TableField {
    name: string;
    type: string;
    constraint?: string;
}

/**
 * Column data extractor for D2 format
 */
class ColumnDataExtractor {
    /**
     * Extract field name from column data
     */
    public extractName(col: any): string {
        if (typeof col.name === 'string') {
            return col.name;
        }
        if (col.name && typeof col.name === 'object') {
            return col.name.label || col.name.value || col.name.id || String(col.name);
        }
        return 'field';
    }

    /**
     * Extract field type from column data
     */
    public extractType(col: any): string {
        if (typeof col.type === 'string') {
            return col.type;
        }
        if (col.type && typeof col.type === 'object') {
            return col.type.label || col.type.value || col.type.id || String(col.type);
        }
        return 'text';
    }

    /**
     * Extract constraint from column data
     */
    public extractConstraint(col: any): string | undefined {
        const rawConstraint = col.constraint || col.name?.constraint;

        if (typeof rawConstraint === 'string') {
            return rawConstraint;
        }
        if (rawConstraint && typeof rawConstraint === 'object') {
            return rawConstraint.label || rawConstraint.value || String(rawConstraint);
        }
        return undefined;
    }

    /**
     * Extract a complete field from column data
     */
    public extract(col: any): TableField | null {
        if (!col || !col.name) return null;

        return {
            name: this.extractName(col),
            type: this.extractType(col),
            constraint: this.extractConstraint(col),
        };
    }
}

/**
 * Table field parser
 * Parses table fields from D2 sql_table nodes
 */
export class TableFieldParser {
    private readonly columnExtractor: ColumnDataExtractor;

    constructor() {
        this.columnExtractor = new ColumnDataExtractor();
    }

    /**
     * Parse table fields from D2 node (sql_table)
     * Tries columns array first, falls back to fields array
     */
    public parse(node: D2Node): TableField[] {
        // Try parsing from D2 sql_table columns format
        if (node.columns && Array.isArray(node.columns)) {
            const fields = this.parseFromColumns(node.columns);
            if (fields.length > 0) {
                return fields;
            }
        }

        // Fallback to fields array
        if (node.fields && Array.isArray(node.fields)) {
            return node.fields as TableField[];
        }

        return [];
    }

    /**
     * Parse fields from columns array
     */
    private parseFromColumns(columns: any[]): TableField[] {
        const fields: TableField[] = [];

        columns.forEach((col: any) => {
            const field = this.columnExtractor.extract(col);
            if (field) {
                fields.push(field);
            }
        });

        return fields;
    }
}
