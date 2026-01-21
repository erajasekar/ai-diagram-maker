/**
 * Class diagram utilities for UML-style class rendering
 * Handles class box dimensions, field/method formatting, and geometry scaling
 */

import type { D2Node, D2Edge, D2ToDrawioConfig, D2Visibility } from '@/types/drawio';
import { D2_VISIBILITY } from '@/types/drawio';
import {
    escapeXml,
    CLASS_DIAGRAM_CONSTANTS,
    DRAWIO_FONT_SIZES,
} from '@/lib/constants/drawio-constants';
import { NumberValidator } from '../drawio/geometry/geometry-utils';
import { ClassBoxDimensionCalculator } from './class-diagram/dimension-calculator';
import { ClassColorSchemeProvider } from './class-diagram/color-scheme';
import { VisibilityConverter, ClassHtmlContentGenerator, ClassContentMetricsAnalyzer } from './class-diagram/html-generator';

/**
 * @deprecated Use VisibilityConverter from class-diagram/html-generator instead
 */
export { VisibilityConverter } from './class-diagram/html-generator';

/**
 * @deprecated Use ClassContentMetricsAnalyzer from class-diagram/html-generator instead
 */
export class ClassContentAnalyzer {
    private readonly metricsAnalyzer: ClassContentMetricsAnalyzer;

    constructor() {
        this.metricsAnalyzer = new ClassContentMetricsAnalyzer();
    }

    /**
     * @deprecated Use ClassContentMetricsAnalyzer.analyze() instead
     */
    public computeMetrics(node: D2Node): {
        maxLineChars: number;
        fieldCount: number;
        methodCount: number;
    } {
        const className = node.label || node.id;
        const fields = (node.fields ?? []) as any[];
        const methods = (node.methods ?? []) as any[];
        return this.metricsAnalyzer.analyze(className, fields, methods);
    }
}

/**
 * @deprecated Use ClassBoxDimensionCalculator from class-diagram/dimension-calculator instead
 */
export { ClassBoxDimensionCalculator } from './class-diagram/dimension-calculator';

/**
 * Scale ratio calculator for class diagrams
 * Calculates appropriate scaling factor based on content-driven dimensions
 */
class ScaleRatioCalculator {
    private readonly dimensionCalculator: ClassBoxDimensionCalculator;

    constructor() {
        this.dimensionCalculator = new ClassBoxDimensionCalculator();
    }

    /**
     * Calculate median scale ratio based on desired vs original widths
     * Uses median to avoid outliers affecting the overall scale
     */
    public calculate(classShapes: D2Node[]): number {
        const ratios = this.collectValidRatios(classShapes);

        if (ratios.length === 0) {
            return 0.5; // Default fallback
        }

        return this.calculateMedianRatio(ratios);
    }

    /**
     * Collect all valid scale ratios from class shapes
     */
    private collectValidRatios(classShapes: D2Node[]): number[] {
        return classShapes
            .map(s => this.calculateShapeRatio(s))
            .filter((v): v is number => typeof v === 'number' && isFinite(v) && v > 0);
    }

    /**
     * Calculate scale ratio for a single shape
     */
    private calculateShapeRatio(shape: D2Node): number | null {
        const originalWidth = shape.width ?? 0;
        if (!originalWidth || originalWidth <= 0) return null;

        const desiredWidth = this.dimensionCalculator.compute(shape).width;
        return desiredWidth / originalWidth;
    }

    /**
     * Calculate median ratio with clamping
     */
    private calculateMedianRatio(ratios: number[]): number {
        ratios.sort((a, b) => a - b);
        const medianRatio = ratios[Math.floor(ratios.length / 2)];

        return NumberValidator.clamp(
            medianRatio,
            CLASS_DIAGRAM_CONSTANTS.scaleMin,
            CLASS_DIAGRAM_CONSTANTS.scaleMax
        );
    }
}

/**
 * Shape geometry scaler
 * Scales shape positions and dimensions with special handling for specific shape types
 */
class ShapeGeometryScaler {
    private readonly dimensionCalculator: ClassBoxDimensionCalculator;

    constructor() {
        this.dimensionCalculator = new ClassBoxDimensionCalculator();
    }

    /**
     * Scale a single shape with special handling for class and title shapes
     */
    public scale(shape: D2Node, scale: number, marginX: number, marginY: number): D2Node {
        const scaled = this.createScaledShape(shape, scale, marginX, marginY);
        this.applySpecialDimensions(scaled, shape);
        return scaled;
    }

    /**
     * Create scaled copy of shape with basic transformations
     */
    private createScaledShape(shape: D2Node, scale: number, marginX: number, marginY: number): D2Node {
        return {
            ...shape,
            position: this.scalePosition(shape, scale, marginX, marginY),
            width: shape.width ? Math.round(shape.width * scale) : shape.width,
            height: shape.height ? Math.round(shape.height * scale) : shape.height,
        };
    }

    /**
     * Scale position with margin offset
     */
    private scalePosition(shape: D2Node, scale: number, marginX: number, marginY: number) {
        return {
            x: Math.round((shape.position?.x ?? 0) * scale + marginX),
            y: Math.round((shape.position?.y ?? 0) * scale + marginY),
        };
    }

    /**
     * Apply special dimension overrides for specific shape types
     */
    private applySpecialDimensions(scaled: D2Node, original: D2Node): void {
        if (this.isClassShape(original)) {
            this.applyClassDimensions(scaled, original);
        } else if (this.isTitleShape(original)) {
            this.applyTitleDimensions(scaled);
        }
    }

    private isClassShape(shape: D2Node): boolean {
        return shape.shape === 'class';
    }

    private isTitleShape(shape: D2Node): boolean {
        return shape.shape === 'text' && shape.id === 'title';
    }

    private applyClassDimensions(scaled: D2Node, original: D2Node): void {
        const dims = this.dimensionCalculator.compute(original);
        scaled.width = dims.width;
        scaled.height = dims.height;
    }

    private applyTitleDimensions(scaled: D2Node): void {
        scaled.width = CLASS_DIAGRAM_CONSTANTS.titleWidth;
        scaled.height = CLASS_DIAGRAM_CONSTANTS.titleHeight;
    }
}

/**
 * Class diagram geometry scaler - handles complete diagram scaling
 */
export class ClassDiagramGeometryScaler {
    private readonly ratioCalculator: ScaleRatioCalculator;
    private readonly shapeScaler: ShapeGeometryScaler;

    constructor() {
        this.ratioCalculator = new ScaleRatioCalculator();
        this.shapeScaler = new ShapeGeometryScaler();
    }

    /**
     * Scale class diagram geometry to match Draw.io proportions
     * D2's class sizing tends to be much larger than Draw.io expects
     */
    public scale(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
        const classShapes = shapes.filter(s => s.shape === 'class');
        if (classShapes.length === 0) {
            return { shapes, edges };
        }

        const scale = this.ratioCalculator.calculate(classShapes);
        const marginX = CLASS_DIAGRAM_CONSTANTS.marginX;
        const marginY = CLASS_DIAGRAM_CONSTANTS.marginY;

        return {
            shapes: this.scaleShapes(shapes, scale, marginX, marginY),
            edges: this.scaleEdges(edges, scale, marginX, marginY)
        };
    }

    private scaleShapes(shapes: D2Node[], scale: number, marginX: number, marginY: number): D2Node[] {
        return shapes.map(s => this.shapeScaler.scale(s, scale, marginX, marginY));
    }

    private scaleEdges(edges: D2Edge[], scale: number, marginX: number, marginY: number): D2Edge[] {
        return edges.map(e => ({
            ...e,
            route: (e.route ?? []).map(p => ({
                x: Math.round(p.x * scale + marginX),
                y: Math.round(p.y * scale + marginY),
            }))
        }));
    }
}

// Color scheme and HTML generation now handled by dedicated modules
// See: class-diagram/color-scheme.ts and class-diagram/html-generator.ts

/**
 * Class cell factory - creates class diagram cells
 * Orchestrates color scheme, HTML generation, and XML building
 */
export class ClassCellFactory {
    private readonly colorSchemeProvider: ClassColorSchemeProvider;
    private readonly htmlGenerator: ClassHtmlContentGenerator;

    constructor() {
        this.colorSchemeProvider = new ClassColorSchemeProvider();
        this.htmlGenerator = new ClassHtmlContentGenerator();
    }

    /**
     * Create a class diagram cell with UML-style formatting
     */
    public create(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
        const { position, className, fields, methods } = this.extractNodeData(node, config);
        const colors = this.colorSchemeProvider.getColorScheme(node);
        const htmlContent = this.htmlGenerator.generate(className, fields, methods, colors.headerBgColor, colors.headerTextColor);

        return this.buildCellXml(cellId, htmlContent, colors, position);
    }

    /**
     * Extract relevant data from node
     */
    private extractNodeData(node: D2Node, config: D2ToDrawioConfig) {
        return {
            position: {
                x: node.position?.x ?? 0,
                y: node.position?.y ?? 0,
                width: node.width ?? (config.defaultWidth || 150),
                height: node.height ?? (config.defaultHeight || 90),
            },
            className: node.label || node.id,
            fields: (node.fields ?? []) as any[],
            methods: (node.methods ?? []) as any[],
        };
    }

    /**
     * Build complete cell XML
     */
    private buildCellXml(
        cellId: string,
        htmlContent: string,
        colors: any,
        position: { x: number; y: number; width: number; height: number }
    ): string {
        const escapedValue = escapeXml(htmlContent);
        const style = this.buildCellStyle(colors);

        return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${position.height}" width="${position.width}" x="${position.x}" y="${position.y}" as="geometry" />
        </mxCell>`;
    }

    /**
     * Build Draw.io style string
     */
    private buildCellStyle(colors: any): string {
        return `verticalAlign=top;align=left;overflow=fill;fontSize=${DRAWIO_FONT_SIZES.classBox};fontFamily=Helvetica;html=1;fillColor=${colors.innerBgColor};strokeColor=${colors.borderColor};fontColor=${colors.innerTextColor};`;
    }
}

// ========================================
// Legacy function exports for backward compatibility
// ========================================

/**
 * @deprecated Use VisibilityConverter class instead
 */
export function visibilityToPrefix(visibility: D2Visibility | undefined): string {
    const converter = new VisibilityConverter();
    return converter.toUmlSymbol(visibility);
}

/**
 * @deprecated Use ClassContentAnalyzer class instead
 */
export function computeClassContentMetrics(node: D2Node): {
    maxLineChars: number;
    fieldCount: number;
    methodCount: number;
} {
    const analyzer = new ClassContentAnalyzer();
    return analyzer.computeMetrics(node);
}

/**
 * @deprecated Use ClassBoxDimensionCalculator class instead
 */
export function computeClassBoxDimensions(node: D2Node): { width: number; height: number } {
    const calculator = new ClassBoxDimensionCalculator();
    return calculator.compute(node);
}

/**
 * @deprecated Use ClassDiagramGeometryScaler class instead
 */
export function scaleClassDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    const scaler = new ClassDiagramGeometryScaler();
    return scaler.scale(shapes, edges);
}

/**
 * @deprecated Use ClassCellFactory class instead
 */
export function createClassCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const factory = new ClassCellFactory();
    return factory.create(node, cellId, config);
}
