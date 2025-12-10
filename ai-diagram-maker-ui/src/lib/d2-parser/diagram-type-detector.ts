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
    return /:\s*[^\n]*\blayer\b/i.test(d2Code);
}

export function isFlowchartDiagram(d2Code: string): boolean {
    return /shape:\s*(oval|rectangle|diamond|hexagon|parallelogram|triangle)/i.test(d2Code);
}
