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
    const lines = code.split('\n');
    const elementLines = lines.slice(startLine, endLine + 1);
    const elementCode = elementLines.join('\n');

    const elementType = determineElementType(elementCode, selectedDiagramId);

    if (!elementType) {
        return null;
    }

    switch (elementType) {
        case 'field':
            return parseField(elementCode, startLine, endLine, selectedDiagramId);
        case 'node':
            try {
                const node = parseNode(elementCode, startLine, endLine, selectedDiagramId, diagramType);
                if (process.env.NODE_ENV === 'development') {
                    // eslint-disable-next-line no-console
                    console.debug('PARSER_DEBUG: parseNode result for', selectedDiagramId, { node, startLine, endLine, diagramType });
                }
                return node;
            } catch (e) {
                // eslint-disable-next-line no-console
                console.error('PARSER_ERROR: parseNode threw', e);
                return null;
            }
        case 'edge':
            return parseEdge(elementCode, startLine, endLine, selectedDiagramId, diagramType);
        case 'markdown':
            return parseMarkdown(elementCode, startLine, endLine, selectedDiagramId);
        default:
            return null;
    }
}
