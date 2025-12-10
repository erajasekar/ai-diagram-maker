/**
 * Helper utilities for parsing D2 elements
 */

import type { D2ElementType } from '../types';

/**
 * Determines the type of D2 element from code and ID
 */
export function determineElementType(code: string, selectedDiagramId: string): D2ElementType | null {
    if (selectedDiagramId.includes('->') || selectedDiagramId.includes('<-') || selectedDiagramId.includes('<->') || selectedDiagramId.includes('--')) {
        return 'edge';
    }

    if (selectedDiagramId.includes('::')) {
        return 'field';
    }

    if (code.includes('->') || code.includes('<-') || code.includes('<->') || code.includes('--')) {
        return 'edge';
    }

    if (code.includes('|md')) {
        return 'markdown';
    }

    if (code.includes('{') || code.trim().match(/^[\w-]+:\s*\w+/)) {
        return 'node';
    }

    return 'unknown';
}

/**
 * Removes leading indentation from text while preserving relative indentation
 */
export function dedent(text: string): string {
    const lines = text.replace(/\t/g, '    ').split('\n');
    while (lines.length && lines[0].trim() === '') lines.shift();
    while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
    const indents = lines
        .filter(l => l.trim() !== '')
        .map(l => l.match(/^\s*/)?.[0].length || 0);
    const minIndent = indents.length ? Math.min(...indents) : 0;
    if (minIndent > 0) {
        return lines.map(l => l.slice(minIndent)).join('\n');
    }
    return lines.join('\n');
}
