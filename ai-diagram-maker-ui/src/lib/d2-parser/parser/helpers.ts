import type { D2ElementType } from '../types';
import { isEdgePattern, isFieldPattern } from './arrow-detection-utils';

export function determineElementType(code: string, selectedDiagramId: string): D2ElementType | null {
    if (isEdgePattern(selectedDiagramId)) {
        return 'edge';
    }

    if (isFieldPattern(selectedDiagramId)) {
        return 'field';
    }

    if (isEdgePattern(code)) {
        return 'edge';
    }
    const lines = code.split('\n');
    let depth = 0;
    for (const raw of lines) {
        const line = raw.trim();
        if (line.includes('{')) depth++;
        if (line.includes('}')) depth = Math.max(0, depth - 1);
        // We're looking for `label: |md` at depth 1 (inside the declared block)
        if (depth === 1 && /label:\s*\|+\w*/.test(line)) {
            // If the very first non-empty line matches a declaration, inspect the id
            const firstLine = lines.find(l => l.trim() !== '')?.trim() || '';
            const declMatch = firstLine.match(/^([\w-]+):\s*([^{]+)?\s*(\{|$)/);
            if (declMatch) {
                const declaredId = declMatch[1];
                if (declaredId.toLowerCase() === 'title') {
                    return 'markdown';
                }
                break;
            }
            return 'markdown';
        }
    }

    if (code.includes('{') || code.trim().match(/^[\w-]+:\s*\w+/)) {
        return 'node';
    }

    return 'unknown';
}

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
