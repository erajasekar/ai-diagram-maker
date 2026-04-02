import type { IRNode, IRNodeShape } from '../types';
import { escapeLabelForMermaid } from './escape-utils';

const SUPPORTED_SHAPES: Partial<Record<string, IRNodeShape>> = {
    rectangle: 'rectangle',
    square: 'rectangle',
    person: 'person',
    cylinder: 'cylinder',
    circle: 'circle',
    diamond: 'diamond',
    hexagon: 'hexagon',
    parallelogram: 'parallelogram',
    // `sql_table` is a D2 convenience for ER/table blocks; in flowcharts we want a plain box,
    // not Mermaid's database/cylinder node.
    sql_table: 'rectangle',
};

export function mapD2ShapeToIR(shape: string | undefined): IRNodeShape {
    if (!shape) return 'rectangle';
    const normalized = shape.trim();
    return SUPPORTED_SHAPES[normalized] ?? 'rectangle';
}

export function emitNodeLine(node: IRNode): string | null {
    const id = node.id;
    const label = escapeLabelForMermaid(node.label);

    switch (node.shape) {
        case 'person':
            // Mermaid flowcharts don't have a true "person" shape; emit rectangle for predictable layouts.
            return `${id}["${label}"]`;
        case 'cylinder':
            return `${id}[("${label}")]`;
        case 'circle':
            return `${id}(("${label}"))`;
        case 'diamond':
            return `${id}{"${label}"}`;
        case 'hexagon':
            return `${id}{{"${label}"}}`;
        case 'parallelogram':
            return `${id}[/"${label}"/]`;
        case 'rectangle':
        default:
            return `${id}["${label}"]`;
    }
}
