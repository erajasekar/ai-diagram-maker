/**
 * Diagram Type Detection Utility
 * Detects if a D2 diagram is an ERD or UML class diagram
 */

/**
 * Checks if the D2 code contains ERD elements (sql_table shapes)
 */
export function isERDiagram(d2Code: string): boolean {
    // Check for sql_table shape declarations
    return /shape:\s*sql_table/i.test(d2Code);
}

/**
 * Checks if the D2 code contains UML class diagram elements
 */
export function isUMLClassDiagram(d2Code: string): boolean {
    // Check for class shape declarations
    return /shape:\s*class/i.test(d2Code);
}

/**
 * Checks if the diagram is either ERD or UML class diagram
 * In these diagram types, only color editing should be allowed
 */
export function isStructuredDiagram(d2Code: string): boolean {
    return isERDiagram(d2Code) || isUMLClassDiagram(d2Code);
}

/**
 * Checks if the D2 code declares a sequence diagram.
 * We detect a sequence diagram by looking for `shape: sequence_diagram`.
 */
export function isSequenceDiagram(d2Code: string): boolean {
    return /shape:\s*sequence_diagram/i.test(d2Code);
}
