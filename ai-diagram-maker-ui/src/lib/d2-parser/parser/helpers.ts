import type { D2ElementType } from '../types';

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

    // Only treat as a top-level markdown block when a top-level `label: |md` exists.
    // Avoid classifying the whole extracted block as markdown when nested children contain `|md`.
    const lines = code.split('\n');
    let depth = 0;
    for (const raw of lines) {
        const line = raw.trim();
        if (line.includes('{')) depth++;
        if (line.includes('}')) depth = Math.max(0, depth - 1);
        // We're looking for `label: |md` at depth 1 (inside the declared block)
        if (depth === 1 && /label:\s*\|+\w*/.test(line)) {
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
