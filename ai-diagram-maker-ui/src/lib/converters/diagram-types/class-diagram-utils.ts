/**
 * Class diagram utilities for UML-style class rendering
 * Handles class box dimensions, field/method formatting, and geometry scaling
 */

import type { D2Node, D2Edge, D2ToDrawioConfig, D2ClassField, D2ClassMethod, D2Visibility } from '@/types/drawio';
import {
    escapeXml,
    CLASS_DIAGRAM_CONSTANTS,
    DRAWIO_COLORS,
    DRAWIO_FONT_SIZES,
} from '@/lib/constants/drawio-constants';
import { clampNumber } from '../utils/geometry-utils';

/**
 * Convert visibility modifier to UML prefix symbol
 */
export function visibilityToPrefix(visibility: D2Visibility | undefined): string {
    switch (visibility) {
        case 'private':
            return '-';
        case 'protected':
            return '#';
        case 'package':
            return '~';
        case 'public':
        default:
            return '+';
    }
}

/**
 * Compute content metrics for class diagram (max line length, field/method counts)
 */
export function computeClassContentMetrics(node: D2Node): {
    maxLineChars: number;
    fieldCount: number;
    methodCount: number;
} {
    const fields = (node.fields ?? []) as D2ClassField[];
    const methods = (node.methods ?? []) as D2ClassMethod[];

    const fieldLines = fields.map(f => `${visibilityToPrefix(f.visibility)} ${f.name}: ${f.type}`);
    const methodLines = methods.map(m => {
        const returnType = m.return ? `: ${m.return}` : '';
        return `${visibilityToPrefix(m.visibility)} ${m.name}${returnType}`;
    });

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

/**
 * Compute appropriate dimensions for class box based on content
 */
export function computeClassBoxDimensions(node: D2Node): { width: number; height: number } {
    // These constants are tuned to match the reference Draw.io output:
    // - widths around 150-170 for typical class boxes
    // - heights proportional to attributes/methods
    const { maxLineChars, fieldCount, methodCount } = computeClassContentMetrics(node);

    const width = clampNumber(
        Math.ceil(maxLineChars * CLASS_DIAGRAM_CONSTANTS.charWidth + CLASS_DIAGRAM_CONSTANTS.padding),
        CLASS_DIAGRAM_CONSTANTS.minWidth,
        CLASS_DIAGRAM_CONSTANTS.maxWidth
    );

    const headerHeight = CLASS_DIAGRAM_CONSTANTS.headerHeight;
    const rowHeight = CLASS_DIAGRAM_CONSTANTS.rowHeight;
    const hrHeight = CLASS_DIAGRAM_CONSTANTS.hrHeight;
    const hasFields = fieldCount > 0;
    const hasMethods = methodCount > 0;

    const hrCount = (hasFields ? 1 : 0) + (hasMethods ? 1 : 0);
    const rows = fieldCount + methodCount;

    const height = headerHeight + (rows * rowHeight) + (hrCount * hrHeight) + 14;

    return {
        width,
        height: clampNumber(height, CLASS_DIAGRAM_CONSTANTS.minHeight, CLASS_DIAGRAM_CONSTANTS.maxHeight),
    };
}

/**
 * Calculate median scale ratio for class diagram based on desired vs original widths
 */
function calculateClassScaleRatio(classShapes: D2Node[]): number {
    const ratios = classShapes
        .map(s => {
            const originalWidth = s.width ?? 0;
            if (!originalWidth || originalWidth <= 0) return null;
            const desiredWidth = computeClassBoxDimensions(s).width;
            return desiredWidth / originalWidth;
        })
        .filter((v): v is number => typeof v === 'number' && isFinite(v) && v > 0);

    ratios.sort((a, b) => a - b);
    const medianRatio = ratios.length
        ? ratios[Math.floor(ratios.length / 2)]
        : 0.5;

    return clampNumber(medianRatio, CLASS_DIAGRAM_CONSTANTS.scaleMin, CLASS_DIAGRAM_CONSTANTS.scaleMax);
}

/**
 * Scale a single shape with special handling for class and title shapes
 */
function scaleShape(shape: D2Node, scale: number, marginX: number, marginY: number): D2Node {
    const scaled: D2Node = {
        ...shape,
        position: {
            x: Math.round((shape.position?.x ?? 0) * scale + marginX),
            y: Math.round((shape.position?.y ?? 0) * scale + marginY),
        },
        width: shape.width ? Math.round(shape.width * scale) : shape.width,
        height: shape.height ? Math.round(shape.height * scale) : shape.height,
    };

    // For class shapes, override width/height based on content
    if (shape.shape === 'class') {
        const dims = computeClassBoxDimensions(shape);
        scaled.width = dims.width;
        scaled.height = dims.height;
    }

    // For title block, use fixed dimensions
    if (shape.shape === 'text' && shape.id === 'title') {
        scaled.width = CLASS_DIAGRAM_CONSTANTS.titleWidth;
        scaled.height = CLASS_DIAGRAM_CONSTANTS.titleHeight;
    }

    return scaled;
}

/**
 * Scale class diagram geometry to match Draw.io proportions
 * D2's class sizing tends to be much larger than Draw.io expects
 */
export function scaleClassDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    const classShapes = shapes.filter(s => s.shape === 'class');
    if (classShapes.length === 0) {
        return { shapes, edges };
    }

    const scale = calculateClassScaleRatio(classShapes);
    const marginX = CLASS_DIAGRAM_CONSTANTS.marginX;
    const marginY = CLASS_DIAGRAM_CONSTANTS.marginY;

    const scaledShapes = shapes.map(s => scaleShape(s, scale, marginX, marginY));

    const scaledEdges = edges.map(e => ({
        ...e,
        route: (e.route ?? []).map(p => ({
            x: Math.round(p.x * scale + marginX),
            y: Math.round(p.y * scale + marginY),
        }))
    }));

    return { shapes: scaledShapes, edges: scaledEdges };
}

/**
 * Determine class cell colors based on D2 custom colors or Draw.io defaults
 */
function determineClassColors(node: D2Node): {
    headerBgColor: string;
    headerTextColor: string;
    innerBgColor: string;
    innerTextColor: string;
    borderColor: string;
} {
    // D2 default theme colors that should be replaced with Draw.io defaults
    const D2_DEFAULT_FILL = '#212121';
    const D2_DEFAULT_STROKE = '#e0e0e0';

    const hasCustomFill = node.style?.fill && node.style.fill !== D2_DEFAULT_FILL;
    const hasCustomStroke = node.style?.stroke && node.style.stroke !== D2_DEFAULT_STROKE;
    const hasCustomColors = hasCustomFill || hasCustomStroke;

    if (hasCustomColors) {
        // D2 rendering with custom colors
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

    // Draw.io default class diagram colors
    return {
        headerBgColor: DRAWIO_COLORS.classHeaderBg,
        headerTextColor: 'white',
        innerBgColor: DRAWIO_COLORS.white,
        innerTextColor: DRAWIO_COLORS.black,
        borderColor: DRAWIO_COLORS.black,
    };
}

/**
 * Generate HTML content for class cell (header, fields, methods)
 */
function generateClassCellHtml(
    className: string,
    fields: D2ClassField[],
    methods: D2ClassMethod[],
    headerBgColor: string,
    headerTextColor: string
): string {
    const parts: string[] = [];
    parts.push(`<p style="margin:0px;margin-top:4px;text-align:center;background-color:${headerBgColor};"><b style="color: ${headerTextColor};">${className}</b></p>`);

    if (fields.length > 0) {
        parts.push('<hr size="1">');
        fields.forEach((f) => {
            const prefix = visibilityToPrefix(f.visibility);
            parts.push(`<p style="margin:0px;margin-left:4px;">${prefix} ${f.name}: ${f.type}</p>`);
        });
    }

    if (methods.length > 0) {
        parts.push('<hr size="1">');
        methods.forEach((m) => {
            const prefix = visibilityToPrefix(m.visibility);
            const returnType = m.return ? `: ${m.return}` : '';
            parts.push(`<p style="margin:0px;margin-left:4px;">${prefix} ${m.name}${returnType}</p>`);
        });
    }

    return parts.join('');
}

/**
 * Create a class diagram cell with UML-style formatting
 */
export function createClassCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || 150);
    const height = node.height ?? (config.defaultHeight || 90);

    const className = node.label || node.id;
    const fields = (node.fields ?? []) as D2ClassField[];
    const methods = (node.methods ?? []) as D2ClassMethod[];

    const colors = determineClassColors(node);

    const htmlValue = generateClassCellHtml(className, fields, methods, colors.headerBgColor, colors.headerTextColor);
    const escapedValue = escapeXml(htmlValue);

    const style = `verticalAlign=top;align=left;overflow=fill;fontSize=${DRAWIO_FONT_SIZES.classBox};fontFamily=Helvetica;html=1;fillColor=${colors.innerBgColor};strokeColor=${colors.borderColor};fontColor=${colors.innerTextColor};`;

    return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${height}" width="${width}" x="${x}" y="${y}" as="geometry" />
        </mxCell>`;
}
