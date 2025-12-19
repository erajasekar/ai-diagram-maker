import type { DiagramType } from './constants/diagram-edit-info';

export function isERDiagram(d2Code: string): boolean {
    // Check for sql_table shape declarations
    return /shape:\s*sql_table/i.test(d2Code);
}

export function isUMLClassDiagram(d2Code: string): boolean {
    // Check for class shape declarations
    return /shape:\s*class/i.test(d2Code);
}

export function isStructuredDiagram(d2Code: string): boolean {
    return isERDiagram(d2Code) || isUMLClassDiagram(d2Code);
}

export function isSequenceDiagram(d2Code: string): boolean {
    return /shape:\s*sequence_diagram/i.test(d2Code);
}

export function isLayerDiagram(d2Code: string): boolean {
    // Check for layer keyword in labels or common layer diagram patterns
    // Also check for nested blocks with both outer and inner elements
    if (/:\s*[^\n]*\blayer\b/i.test(d2Code)) {
        return true;
    }

    // Check for pattern of container blocks with nested blocks inside
    // Pattern: identifier: Label { ... nested_id: { ... } ... }
    const containerPattern = /\w+:\s*[^{]*\{[^}]*\w+:\s*[^{]*\{/;
    return containerPattern.test(d2Code);
}

export function isFlowchartDiagram(d2Code: string): boolean {
    // Check for explicit flowchart shape marker
    if (/shape:\s*flowchart/i.test(d2Code)) {
        return true;
    }

    // Exclude layer diagrams first - if the diagram has nested container structure, it's a layer diagram not a flowchart
    // Check for pattern: identifier: Label { ... nested_id: { ... } ... }
    const hasNestedContainers = /\w+:\s*[^{]*\{[^}]*\w+:\s*[^{]*\{/.test(d2Code);
    if (hasNestedContainers) {
        return false; // This is a layer diagram, not a flowchart
    }

    // Check for flowchart-specific shapes (oval, diamond, hexagon, etc.)
    // These shapes are strong indicators of flowcharts
    const hasFlowchartShapes = /shape:\s*(oval|diamond|hexagon|parallelogram|trapezoid|cylinder|step|document|stored_data|callout)/i.test(d2Code);

    if (hasFlowchartShapes) {
        return true;
    }

    // Additional heuristic: if we have rectangle shapes AND arrow edges, likely a flowchart
    // But only if there are NO nested containers (already checked above)
    const hasRectangles = /shape:\s*rectangle/i.test(d2Code);
    const hasArrows = /\s*(->|-->)\s*\w+:/i.test(d2Code);

    if (hasRectangles && hasArrows) {
        return true;
    }

    return false;
}

/**
 * Determines the diagram type from D2 code
 * @param d2Code - The D2 code to analyze
 * @returns The diagram type or undefined if not determinable
 */
export function getDiagramType(d2Code: string): DiagramType {
    if (isERDiagram(d2Code)) return 'erd';
    if (isUMLClassDiagram(d2Code)) return 'class';
    if (isSequenceDiagram(d2Code)) return 'sequence';
    // Check flowchart BEFORE layer to avoid false positives
    if (isFlowchartDiagram(d2Code)) return 'flowchart';
    if (isLayerDiagram(d2Code) && !isStructuredDiagram(d2Code)) return 'layer';
    if (isStructuredDiagram(d2Code)) return 'structured';

    return undefined;
}