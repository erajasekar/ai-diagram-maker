/**
 * Class diagram utilities for UML-style class rendering
 * Handles class box dimensions, field/method formatting, and geometry scaling
 */

import type { D2Node, D2Edge, D2ToDrawioConfig, D2ClassField, D2ClassMethod, D2Visibility } from '@/types/drawio';
import { D2_VISIBILITY } from '@/types/drawio';
import {
    escapeXml,
    CLASS_DIAGRAM_CONSTANTS,
    DRAWIO_COLORS,
    DRAWIO_FONT_SIZES,
} from '@/lib/constants/drawio-constants';
import { NumberValidator } from '../drawio/geometry-utils';

/**
 * Visibility converter - handles UML visibility prefix symbols
 */
export class VisibilityConverter {
    /**
     * Convert visibility modifier to UML prefix symbol
     */
    public toPrefix(visibility: D2Visibility | undefined): string {
        return visibility ? D2_VISIBILITY[visibility] : D2_VISIBILITY.public;
    }
}

/**
 * Class content analyzer - analyzes class fields and methods
 */
export class ClassContentAnalyzer {
    private readonly visibilityConverter: VisibilityConverter;

    constructor() {
        this.visibilityConverter = new VisibilityConverter();
    }

    /**
     * Compute content metrics for class diagram (max line length, field/method counts)
     */
    public computeMetrics(node: D2Node): {
        maxLineChars: number;
        fieldCount: number;
        methodCount: number;
    } {
        const fields = (node.fields ?? []) as D2ClassField[];
        const methods = (node.methods ?? []) as D2ClassMethod[];

        const fieldLines = fields.map(f => this.formatFieldLine(f));
        const methodLines = methods.map(m => this.formatMethodLine(m));

        const maxLineChars = Math.max(
            (node.label || node.id).length,
            ...fieldLines.map(l => l.length),
            ...methodLines.map(l => l.length),
            0
        );

        return {
            maxLineChars,
            fieldCount: fields.length,
            methodCount: methods.length,
        };
    }

    private formatFieldLine(field: D2ClassField): string {
        return `${this.visibilityConverter.toPrefix(field.visibility)} ${field.name}: ${field.type}`;
    }

    private formatMethodLine(method: D2ClassMethod): string {
        const returnType = method.return ? `: ${method.return}` : '';
        return `${this.visibilityConverter.toPrefix(method.visibility)} ${method.name}${returnType}`;
    }
}

/**
 * Class box dimension calculator
 */
export class ClassBoxDimensionCalculator {
    private readonly contentAnalyzer: ClassContentAnalyzer;

    constructor() {
        this.contentAnalyzer = new ClassContentAnalyzer();
    }

    /**
     * Compute appropriate dimensions for class box based on content
     */
    public compute(node: D2Node): { width: number; height: number } {
        const { maxLineChars, fieldCount, methodCount } = this.contentAnalyzer.computeMetrics(node);

        const width = this.calculateWidth(maxLineChars);
        const height = this.calculateHeight(fieldCount, methodCount);

        return { width, height };
    }

    private calculateWidth(maxLineChars: number): number {
        const calculatedWidth = Math.ceil(
            maxLineChars * CLASS_DIAGRAM_CONSTANTS.charWidth + CLASS_DIAGRAM_CONSTANTS.padding
        );

        return NumberValidator.clamp(
            calculatedWidth,
            CLASS_DIAGRAM_CONSTANTS.minWidth,
            CLASS_DIAGRAM_CONSTANTS.maxWidth
        );
    }

    private calculateHeight(fieldCount: number, methodCount: number): number {
        const headerHeight = CLASS_DIAGRAM_CONSTANTS.headerHeight;
        const rowHeight = CLASS_DIAGRAM_CONSTANTS.rowHeight;
        const hrHeight = CLASS_DIAGRAM_CONSTANTS.hrHeight;

        const hasFields = fieldCount > 0;
        const hasMethods = methodCount > 0;

        const hrCount = (hasFields ? 1 : 0) + (hasMethods ? 1 : 0);
        const rows = fieldCount + methodCount;

        const calculatedHeight = headerHeight + (rows * rowHeight) + (hrCount * hrHeight) + 14;

        return NumberValidator.clamp(
            calculatedHeight,
            CLASS_DIAGRAM_CONSTANTS.minHeight,
            CLASS_DIAGRAM_CONSTANTS.maxHeight
        );
    }
}

/**
 * Scale ratio calculator for class diagrams
 */
class ScaleRatioCalculator {
    private readonly dimensionCalculator: ClassBoxDimensionCalculator;

    constructor() {
        this.dimensionCalculator = new ClassBoxDimensionCalculator();
    }

    /**
     * Calculate median scale ratio based on desired vs original widths
     */
    public calculate(classShapes: D2Node[]): number {
        const ratios = this.collectValidRatios(classShapes);

        if (ratios.length === 0) {
            return 0.5; // Default fallback
        }

        ratios.sort((a, b) => a - b);
        const medianRatio = ratios[Math.floor(ratios.length / 2)];

        return NumberValidator.clamp(
            medianRatio,
            CLASS_DIAGRAM_CONSTANTS.scaleMin,
            CLASS_DIAGRAM_CONSTANTS.scaleMax
        );
    }

    private collectValidRatios(classShapes: D2Node[]): number[] {
        return classShapes
            .map(s => this.calculateShapeRatio(s))
            .filter((v): v is number => typeof v === 'number' && isFinite(v) && v > 0);
    }

    private calculateShapeRatio(shape: D2Node): number | null {
        const originalWidth = shape.width ?? 0;
        if (!originalWidth || originalWidth <= 0) return null;

        const desiredWidth = this.dimensionCalculator.compute(shape).width;
        return desiredWidth / originalWidth;
    }
}

/**
 * Shape geometry scaler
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
        const scaled: D2Node = {
            ...shape,
            position: this.scalePosition(shape, scale, marginX, marginY),
            width: shape.width ? Math.round(shape.width * scale) : shape.width,
            height: shape.height ? Math.round(shape.height * scale) : shape.height,
        };

        // Apply special dimension overrides
        this.applySpecialDimensions(scaled, shape);

        return scaled;
    }

    private scalePosition(shape: D2Node, scale: number, marginX: number, marginY: number) {
        return {
            x: Math.round((shape.position?.x ?? 0) * scale + marginX),
            y: Math.round((shape.position?.y ?? 0) * scale + marginY),
        };
    }

    private applySpecialDimensions(scaled: D2Node, original: D2Node): void {
        // For class shapes, override width/height based on content
        if (original.shape === 'class') {
            const dims = this.dimensionCalculator.compute(original);
            scaled.width = dims.width;
            scaled.height = dims.height;
        }

        // For title block, use fixed dimensions
        if (original.shape === 'text' && original.id === 'title') {
            scaled.width = CLASS_DIAGRAM_CONSTANTS.titleWidth;
            scaled.height = CLASS_DIAGRAM_CONSTANTS.titleHeight;
        }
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

/**
 * Class color scheme determiner
 */
class ClassColorScheme {
    private static readonly D2_DEFAULT_FILL = '#212121';
    private static readonly D2_DEFAULT_STROKE = '#e0e0e0';

    /**
     * Determine class cell colors based on D2 custom colors or Draw.io defaults
     */
    public determine(node: D2Node): {
        headerBgColor: string;
        headerTextColor: string;
        innerBgColor: string;
        innerTextColor: string;
        borderColor: string;
    } {
        const hasCustomFill = this.hasCustomFill(node);
        const hasCustomStroke = this.hasCustomStroke(node);

        if (hasCustomFill || hasCustomStroke) {
            return this.getCustomColorScheme(node, hasCustomFill, hasCustomStroke);
        }

        return this.getDefaultColorScheme();
    }

    private hasCustomFill(node: D2Node): boolean {
        return !!(node.style?.fill && node.style.fill !== ClassColorScheme.D2_DEFAULT_FILL);
    }

    private hasCustomStroke(node: D2Node): boolean {
        return !!(node.style?.stroke && node.style.stroke !== ClassColorScheme.D2_DEFAULT_STROKE);
    }

    private getCustomColorScheme(node: D2Node, hasCustomFill: boolean, hasCustomStroke: boolean) {
        const fillColor = (hasCustomFill ? node.style!.fill : null) || DRAWIO_COLORS.white;
        const strokeColor = (hasCustomStroke ? node.style!.stroke : null) || DRAWIO_COLORS.black;

        return {
            headerBgColor: fillColor,
            headerTextColor: strokeColor,
            innerBgColor: strokeColor,
            innerTextColor: fillColor,
            borderColor: strokeColor,
        };
    }

    private getDefaultColorScheme() {
        return {
            headerBgColor: DRAWIO_COLORS.classHeaderBg,
            headerTextColor: 'white',
            innerBgColor: DRAWIO_COLORS.white,
            innerTextColor: DRAWIO_COLORS.black,
            borderColor: DRAWIO_COLORS.black,
        };
    }
}

/**
 * Class HTML generator - generates HTML content for class cells
 */
class ClassHtmlGenerator {
    private readonly visibilityConverter: VisibilityConverter;

    constructor() {
        this.visibilityConverter = new VisibilityConverter();
    }

    /**
     * Generate HTML content for class cell (header, fields, methods)
     */
    public generate(
        className: string,
        fields: D2ClassField[],
        methods: D2ClassMethod[],
        headerBgColor: string,
        headerTextColor: string
    ): string {
        const parts: string[] = [];

        parts.push(this.generateHeader(className, headerBgColor, headerTextColor));

        if (fields.length > 0) {
            parts.push('<hr size="1">');
            parts.push(...this.generateFieldLines(fields));
        }

        if (methods.length > 0) {
            parts.push('<hr size="1">');
            parts.push(...this.generateMethodLines(methods));
        }

        return parts.join('');
    }

    private generateHeader(className: string, headerBgColor: string, headerTextColor: string): string {
        return `<p style="margin:0px;margin-top:4px;text-align:center;background-color:${headerBgColor};"><b style="color: ${headerTextColor};">${className}</b></p>`;
    }

    private generateFieldLines(fields: D2ClassField[]): string[] {
        return fields.map(f => {
            const prefix = this.visibilityConverter.toPrefix(f.visibility);
            return `<p style="margin:0px;margin-left:4px;">${prefix} ${f.name}: ${f.type}</p>`;
        });
    }

    private generateMethodLines(methods: D2ClassMethod[]): string[] {
        return methods.map(m => {
            const prefix = this.visibilityConverter.toPrefix(m.visibility);
            const returnType = m.return ? `: ${m.return}` : '';
            return `<p style="margin:0px;margin-left:4px;">${prefix} ${m.name}${returnType}</p>`;
        });
    }
}

/**
 * Class cell factory - creates class diagram cells
 */
export class ClassCellFactory {
    private readonly colorScheme: ClassColorScheme;
    private readonly htmlGenerator: ClassHtmlGenerator;

    constructor() {
        this.colorScheme = new ClassColorScheme();
        this.htmlGenerator = new ClassHtmlGenerator();
    }

    /**
     * Create a class diagram cell with UML-style formatting
     */
    public create(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
        const position = this.extractPosition(node, config);
        const className = node.label || node.id;
        const fields = (node.fields ?? []) as D2ClassField[];
        const methods = (node.methods ?? []) as D2ClassMethod[];

        const colors = this.colorScheme.determine(node);
        const htmlValue = this.htmlGenerator.generate(className, fields, methods, colors.headerBgColor, colors.headerTextColor);
        const escapedValue = escapeXml(htmlValue);

        const style = this.buildCellStyle(colors);

        return this.buildCellXml(cellId, style, escapedValue, position);
    }

    private extractPosition(node: D2Node, config: D2ToDrawioConfig) {
        return {
            x: node.position?.x ?? 0,
            y: node.position?.y ?? 0,
            width: node.width ?? (config.defaultWidth || 150),
            height: node.height ?? (config.defaultHeight || 90),
        };
    }

    private buildCellStyle(colors: ReturnType<ClassColorScheme['determine']>): string {
        return `verticalAlign=top;align=left;overflow=fill;fontSize=${DRAWIO_FONT_SIZES.classBox};fontFamily=Helvetica;html=1;fillColor=${colors.innerBgColor};strokeColor=${colors.borderColor};fontColor=${colors.innerTextColor};`;
    }

    private buildCellXml(cellId: string, style: string, escapedValue: string, position: { x: number; y: number; width: number; height: number }): string {
        return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${position.height}" width="${position.width}" x="${position.x}" y="${position.y}" as="geometry" />
        </mxCell>`;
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
    return converter.toPrefix(visibility);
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
