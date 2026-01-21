/**
 * Class Diagram Dimension Calculator
 * Calculates appropriate box dimensions for UML class diagrams
 */

import type { D2Node, D2ClassField, D2ClassMethod } from '@/types/drawio';
import { CLASS_DIAGRAM_CONSTANTS } from '@/lib/constants/drawio-constants';
import { NumberValidator } from '../../drawio/geometry/geometry-utils';
import { ClassContentMetricsAnalyzer } from './html-generator';

/**
 * Width calculator for class boxes
 */
class ClassBoxWidthCalculator {
    /**
     * Calculate width based on maximum line character count
     */
    public calculate(maxLineChars: number): number {
        const calculatedWidth = Math.ceil(
            maxLineChars * CLASS_DIAGRAM_CONSTANTS.charWidth + CLASS_DIAGRAM_CONSTANTS.padding
        );

        return NumberValidator.clamp(
            calculatedWidth,
            CLASS_DIAGRAM_CONSTANTS.minWidth,
            CLASS_DIAGRAM_CONSTANTS.maxWidth
        );
    }
}

/**
 * Height calculator for class boxes
 */
class ClassBoxHeightCalculator {
    /**
     * Calculate height based on field and method counts
     * Height = header + (rows * rowHeight) + (separators * hrHeight) + padding
     */
    public calculate(fieldCount: number, methodCount: number): number {
        const structure = this.analyzeStructure(fieldCount, methodCount);
        const calculatedHeight = this.computeHeight(structure);

        return NumberValidator.clamp(
            calculatedHeight,
            CLASS_DIAGRAM_CONSTANTS.minHeight,
            CLASS_DIAGRAM_CONSTANTS.maxHeight
        );
    }

    /**
     * Analyze class structure to determine layout requirements
     */
    private analyzeStructure(fieldCount: number, methodCount: number) {
        const hasFields = fieldCount > 0;
        const hasMethods = methodCount > 0;
        const separatorCount = (hasFields ? 1 : 0) + (hasMethods ? 1 : 0);
        const totalRows = fieldCount + methodCount;

        return {
            hasFields,
            hasMethods,
            separatorCount,
            totalRows,
        };
    }

    /**
     * Compute total height from structure analysis
     */
    private computeHeight(structure: { separatorCount: number; totalRows: number }): number {
        const { headerHeight, rowHeight, hrHeight } = CLASS_DIAGRAM_CONSTANTS;
        const BOTTOM_PADDING = 14;

        return (
            headerHeight +
            structure.totalRows * rowHeight +
            structure.separatorCount * hrHeight +
            BOTTOM_PADDING
        );
    }
}

/**
 * Complete class box dimension calculator
 * Computes appropriate width and height for UML class boxes
 */
export class ClassBoxDimensionCalculator {
    private readonly metricsAnalyzer: ClassContentMetricsAnalyzer;
    private readonly widthCalculator: ClassBoxWidthCalculator;
    private readonly heightCalculator: ClassBoxHeightCalculator;

    constructor() {
        this.metricsAnalyzer = new ClassContentMetricsAnalyzer();
        this.widthCalculator = new ClassBoxWidthCalculator();
        this.heightCalculator = new ClassBoxHeightCalculator();
    }

    /**
     * Compute appropriate dimensions for class box based on content
     */
    public compute(node: D2Node): { width: number; height: number } {
        const className = node.label || node.id;
        const fields = (node.fields ?? []) as D2ClassField[];
        const methods = (node.methods ?? []) as D2ClassMethod[];

        const metrics = this.metricsAnalyzer.analyze(className, fields, methods);

        return {
            width: this.widthCalculator.calculate(metrics.maxLineChars),
            height: this.heightCalculator.calculate(metrics.fieldCount, metrics.methodCount),
        };
    }
}
