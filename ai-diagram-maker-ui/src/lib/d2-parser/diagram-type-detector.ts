import type { DiagramType } from './constants/diagram-edit-info';
import { DiagramType as APIDigramType } from '@/code2prompt-api-client/models/DiagramType';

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
    // Must have: outer_id: Label { ... nested_id: { ... some_content ... } ... }
    // The key is that there must be actual content inside the nested block
    const lines = d2Code.split('\n');
    let openBraceCount = 0;
    let inOuterContainer = false;
    let hasNestedContainer = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Skip comments and empty lines
        if (!line || line.startsWith('#')) continue;

        // Track opening braces
        const openBraces = (line.match(/\{/g) || []).length;
        const closeBraces = (line.match(/\}/g) || []).length;

        openBraceCount += openBraces - closeBraces;

        // If we're at depth 1 and see an identifier with {, we're entering outer container
        if (openBraceCount === 1 && openBraces > 0 && /^\w+:/.test(line)) {
            inOuterContainer = true;
        }

        // If we're inside outer container (depth >= 1) and see another identifier with {, that's a nested container
        if (inOuterContainer && openBraceCount >= 2 && /^\w+:/.test(line) && openBraces > 0) {
            hasNestedContainer = true;
            break;
        }

        // Reset if we close all braces
        if (openBraceCount === 0) {
            inOuterContainer = false;
        }
    }

    return hasNestedContainer;
}

export function isFlowchartDiagram(d2Code: string): boolean {
    // Check for explicit flowchart shape marker
    if (/shape:\s*flowchart/i.test(d2Code)) {
        return true;
    }

    // Exclude layer diagrams first - use the robust isLayerDiagram check
    if (isLayerDiagram(d2Code)) {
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
    const checks = {
        isERD: isERDiagram(d2Code),
        isClass: isUMLClassDiagram(d2Code),
        isSequence: isSequenceDiagram(d2Code),
        isFlowchart: isFlowchartDiagram(d2Code),
        isLayer: isLayerDiagram(d2Code),
        isStructured: isStructuredDiagram(d2Code)
    };

    console.log('🔍 getDiagramType checks:', checks);

    if (checks.isERD) return 'erd';
    if (checks.isClass) return 'class';
    if (checks.isSequence) return 'sequence';
    // Check flowchart BEFORE layer to avoid false positives
    if (checks.isFlowchart) return 'flowchart';
    if (checks.isLayer && !checks.isStructured) return 'layer';
    if (checks.isStructured) return 'structured';

    return undefined;
}