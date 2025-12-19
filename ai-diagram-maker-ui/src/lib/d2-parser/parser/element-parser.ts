import type { D2Element } from '../types';
import { determineElementType } from './helpers';
import { parseField, parseNode, parseEdge, parseMarkdown } from './type-parsers';

/**
 * Parses a D2 element from code
 */
export function parseD2Element(
    code: string,
    startLine: number,
    endLine: number,
    selectedDiagramId: string,
    diagramType?: string
): D2Element | null {
    console.log('🔧 parseD2Element called:', { selectedDiagramId, diagramType, codePreview: code.substring(0, 50) });

    const lines = code.split('\n');
    const elementLines = lines.slice(startLine, endLine + 1);
    const elementCode = elementLines.join('\n');

    // Determine actual diagram type with fallback
    let actualDiagramType = diagramType;
    if (!actualDiagramType || actualDiagramType === 'layer') {
        // Check if it's actually a sequence diagram
        if (code.includes('shape: sequence_diagram') || code.split('\n').some(line => line.trim() === 'shape: sequence_diagram')) {
            actualDiagramType = 'sequence';
            console.log('🔄 Corrected diagramType from', diagramType, 'to sequence');
        }
    }

    // Pass the full code to determineElementType so it can check for sequence_diagram as fallback
    const elementType = determineElementType(elementCode, selectedDiagramId, actualDiagramType, code);

    if (!elementType) {
        return null;
    }

    switch (elementType) {
        case 'field':
            return parseField(elementCode, startLine, endLine, selectedDiagramId);
        case 'node':
            try {
                const node = parseNode(elementCode, startLine, endLine, selectedDiagramId, actualDiagramType);
                return node;
            } catch (e) {
                return null;
            }
        case 'edge':
            return parseEdge(elementCode, startLine, endLine, selectedDiagramId, actualDiagramType);
        case 'markdown':
            return parseMarkdown(elementCode, startLine, endLine, selectedDiagramId);
        default:
            return null;
    }
}
