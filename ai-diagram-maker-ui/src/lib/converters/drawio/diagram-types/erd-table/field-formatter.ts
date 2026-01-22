/**
 * ERD Table Field Label Formatter
 * Formats field labels with constraint annotations
 */

import type { TableField } from './field-parser';
import { ERD_TABLE_CONSTANTS } from '@/lib/constants/drawio-constants';

/**
 * Constraint type detector
 */
class ConstraintTypeDetector {
    /**
     * Check if constraint is a primary key
     */
    public isPrimaryKey(constraint: string): boolean {
        return constraint.toLowerCase().includes('primary');
    }

    /**
     * Check if constraint is a foreign key
     */
    public isForeignKey(constraint: string): boolean {
        return constraint.toLowerCase().includes('foreign');
    }

    /**
     * Check if constraint is unique
     */
    public isUnique(constraint: string): boolean {
        return constraint.toLowerCase().includes('unique');
    }
}

/**
 * Foreign key formatter
 */
class ForeignKeyFormatter {
    /**
     * Format foreign key field with reference information
     */
    public format(fieldName: string, fieldType: string): string {
        const fkMatch = fieldType.match(/\[FK → ([^\]]+)\]/);

        if (fkMatch) {
            const fkLabel = `${fieldName}: int [FK → ${fkMatch[1]}]`;
            return fkLabel.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
        }

        return `${fieldName}: ${fieldType}`.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'FK';
    }
}

/**
 * Field label formatter for ERD tables
 * Formats field labels with appropriate constraint annotations (PK, FK, UNQ)
 */
export class FieldLabelFormatter {
    private readonly constraintDetector: ConstraintTypeDetector;
    private readonly fkFormatter: ForeignKeyFormatter;

    constructor() {
        this.constraintDetector = new ConstraintTypeDetector();
        this.fkFormatter = new ForeignKeyFormatter();
    }

    /**
     * Format field label with constraint annotations
     * Examples:
     * - "id: int                     PK"
     * - "user_id: int [FK → users]  FK"
     * - "email: varchar [unique]    UNQ"
     */
    public format(field: TableField): string {
        const baseLabel = `${field.name}: ${field.type}`;

        if (!field.constraint || typeof field.constraint !== 'string') {
            return baseLabel;
        }

        return this.formatWithConstraint(field, baseLabel);
    }

    /**
     * Format field with constraint suffix
     */
    private formatWithConstraint(field: TableField, baseLabel: string): string {
        const constraint = field.constraint!;

        if (this.constraintDetector.isPrimaryKey(constraint)) {
            return this.formatPrimaryKey(baseLabel);
        }

        if (this.constraintDetector.isForeignKey(constraint)) {
            return this.fkFormatter.format(field.name, field.type);
        }

        if (this.constraintDetector.isUnique(constraint)) {
            return this.formatUnique(field.name, field.type);
        }

        return baseLabel;
    }

    /**
     * Format primary key field
     */
    private formatPrimaryKey(baseLabel: string): string {
        return baseLabel.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'PK';
    }

    /**
     * Format unique field
     */
    private formatUnique(fieldName: string, fieldType: string): string {
        const uniqueLabel = `${fieldName}: ${fieldType} [unique]`;
        return uniqueLabel.padEnd(ERD_TABLE_CONSTANTS.fieldLabelPadding, ' ') + 'UNQ';
    }
}
