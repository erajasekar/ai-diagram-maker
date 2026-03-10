import type { D2ElementType } from '../types';
import { isEdgePattern, isFieldPattern } from './arrow-detection-utils';
import { LABEL_PIPE_INLINE_REGEX, DECLARATION_REGEX, NODE_DECLARATION_SIMPLE_REGEX, NODE_DECLARATION_QUOTED_LABEL_REGEX, TOPLEVEL_PIPE_LANG_LINE_REGEX } from '@/lib/d2-parser/parser/regex-constants';

export function determineElementType(code: string, selectedDiagramId: string, diagramType?: string, fullD2Code?: string): D2ElementType | null {

    // First, check if the selectedDiagramId itself indicates the element type
    if (isEdgePattern(selectedDiagramId)) {
        console.log('✅ selectedDiagramId is edge pattern, returning edge');
        return 'edge';
    }

    if (isFieldPattern(selectedDiagramId)) {
        console.log('✅ selectedDiagramId is field pattern, returning field');
        return 'field';
    }

    // Check for markdown content BEFORE checking sequence diagram nodes
    const lines = code.split('\n');
    let depth = 0;
    for (const raw of lines) {
        const line = raw.trim();
        if (line.includes('{')) depth++;
        if (line.includes('}')) depth = Math.max(0, depth - 1);
        // We're looking for `label: |md` at depth 1 (inside the declared block)
        if (depth === 1 && LABEL_PIPE_INLINE_REGEX.test(line)) {
            // If the very first non-empty line matches a declaration, inspect the id
            const firstLine = lines.find(l => l.trim() !== '')?.trim() || '';
            const declMatch = firstLine.match(DECLARATION_REGEX);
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

    // For sequence diagrams, if the selected ID is a simple node name (not an edge pattern),
    // treat it as a node even if the extracted code is an edge line
    // Check diagramType first, then fall back to checking the full d2Code
    let isSequenceDiagram = diagramType === 'sequence';
    if (!isSequenceDiagram && fullD2Code) {
        isSequenceDiagram = fullD2Code.includes('shape: sequence_diagram') ||
            fullD2Code.split('\n').some(line => line.trim() === 'shape: sequence_diagram');
    }
    const isSimpleNodeId = !isEdgePattern(selectedDiagramId) && !isFieldPattern(selectedDiagramId);



    // For sequence diagrams with simple node IDs, always return 'node'
    if (isSequenceDiagram && isSimpleNodeId) {
        return 'node';
    }

    // Only check if code is an edge when not a sequence diagram with simple node ID
    if (isEdgePattern(code)) {
        return 'edge';
    }

    if (code.includes('{') || code.trim().match(NODE_DECLARATION_SIMPLE_REGEX) || code.trim().match(NODE_DECLARATION_QUOTED_LABEL_REGEX)) {
        return 'node';
    }

    // Top-level code/markdown block: "id: |lang" or "id: |md" (no braces)
    if (TOPLEVEL_PIPE_LANG_LINE_REGEX.test(code.trim().split('\n')[0]?.trim() ?? '')) {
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
