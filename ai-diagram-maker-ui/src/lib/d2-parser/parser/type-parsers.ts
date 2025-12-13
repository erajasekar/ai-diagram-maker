
import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from '../types';
import { dedent } from './helpers';

export function parseField(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const parts = selectedDiagramId.split('::');
    const parentId = parts[0];
    const fieldName = parts[1];

    const fieldMatch = code.match(/^\s*([+\-#])?([\w-]+)(\(\))?:\s*([^{]+)(?:\s*\{([^}]+)\})?/);
    if (!fieldMatch) {
        console.warn('⚠️ Parser: Failed to parse field:', code);
        return null;
    }

    const visibility = fieldMatch[1] || ''; // +, -, # or empty
    const baseName = fieldMatch[2].trim();
    const isMethod = fieldMatch[3] === '()';
    const typeStr = fieldMatch[4].trim();
    const constraintStr = fieldMatch[5]?.trim();

    const field: D2Field = {
        name: visibility + baseName + (isMethod ? '()' : ''), // Include visibility and method suffix
        type: typeStr,
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: code.length }
        }
    };

    if (constraintStr) {
        const constraintMatch = constraintStr.match(/constraint:\s*(\w+)/);
        if (constraintMatch) {
            field.constraint = constraintMatch[1];
        }
    }

    return {
        type: 'field',
        id: `${parentId}::${fieldName}`,
        range: field.range,
        data: field
    };
}

/**
 * Parses a D2 node element
 */
export function parseNode(code: string, startLine: number, endLine: number, selectedDiagramId: string, diagramType?: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    const nodeIdMatch = firstLine.match(/^([\w-]+):\s*([^{]+)?\s*(\{|$)/);
    if (!nodeIdMatch) {
        return null;
    }

    const nodeId = nodeIdMatch[1];
    const inlineLabel = nodeIdMatch[2]?.trim();

    const node: D2Node = {
        id: nodeId,
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: lines[lines.length - 1].length }
        }
    };

    if (inlineLabel && inlineLabel !== nodeId) {
        node.label = inlineLabel;
        node.labelExplicit = true;
    }

    const style: D2Style = {};
    const fields: D2Field[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (line.startsWith('shape:')) {
            node.shape = line.replace('shape:', '').trim();
        }

        else if (line.startsWith('label:') && !line.includes('|md')) {
            node.label = line.replace('label:', '').trim().replace(/^["']|["']$/g, '');
            node.labelExplicit = true;
        }

        else if (line.startsWith('near:')) {
            node.near = line.replace('near:', '').trim();
        }

        else if (line.startsWith('style.')) {
            const styleMatch = line.match(/^style\.([\w-]+):\s*(.+)/);
            if (styleMatch) {
                const key = styleMatch[1];
                let value: string | number = styleMatch[2].trim().replace(/^["']|["']$/g, '');

                if (!isNaN(Number(value))) {
                    value = Number(value);
                }

                style[key] = value;
            }
        }
        else if (line.match(/^[+\-#]?[\w-]+[:()]/)) {
            if (line.startsWith('#') || line.startsWith('//')) {
                continue;
            }

            const fieldMatch = line.match(/^([+\-#])?([\w-]+)(\(\))?:\s*([^{]+)(?:\s*\{([^}]+)\})?/);
            if (fieldMatch && !line.includes('shape:') && !line.includes('label:') && !line.includes('near:')) {
                const visibility = fieldMatch[1] || '';
                const fieldName = fieldMatch[2].trim();
                const isMethod = fieldMatch[3] === '()';
                const fieldType = fieldMatch[4].trim();
                const constraintStr = fieldMatch[5]?.trim();

                const field: D2Field = {
                    name: visibility + fieldName + (isMethod ? '()' : ''),
                    type: fieldType,
                    range: {
                        start: { line: startLine + i, column: 0 },
                        end: { line: startLine + i, column: line.length }
                    }
                };

                if (constraintStr) {
                    const constraintMatch = constraintStr.match(/constraint:\s*(\w+)/);
                    if (constraintMatch) {
                        field.constraint = constraintMatch[1];
                    }
                }

                fields.push(field);
            }
        }
    }

    if (Object.keys(style).length > 0) {
        node.style = style;
    }

    if (fields.length > 0) {
        node.fields = fields;
    }

    if (!node.label) {
        node.label = nodeId;
        node.labelExplicit = false;
    }

    // For sequence diagram nodes, default shape to 'rectangle' only when
    // the shape was not explicitly provided in the node block. Do not
    // override explicit shape values (e.g., 'square').
    if (diagramType === 'sequence' && (!node.shape || node.shape === '')) {
        node.shape = 'rectangle';
    }

    return {
        type: 'node',
        id: nodeId,
        range: node.range,
        data: node
    };
}

export function parseEdge(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    const edgeMatch = firstLine.match(/^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*"([^"]*)")?/);
    if (!edgeMatch) {
        return null;
    }

    const source = edgeMatch[1];
    let connectionType = edgeMatch[2];
    const target = edgeMatch[3];
    const label = edgeMatch[4];

    if (connectionType === '-->' || connectionType === '<--') {
        connectionType = '->';
    }

    const connection: D2Connection = {
        source,
        target,
        connectionType: connectionType as import('../constants').D2ConnectionType,
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: lines[lines.length - 1].length }
        }
    };

    if (label) {
        connection.label = label;
    }

    const style: D2Style = {};
    let insideBlock = false;
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.endsWith('{')) {
            insideBlock = true;
            continue;
        }
        if (insideBlock && trimmed === '}') {
            insideBlock = false;
            continue;
        }
        if (trimmed.startsWith('style.')) {
            const styleMatch = trimmed.match(/^style\.([\w-]+):\s*(.+)/);
            if (styleMatch) {
                const key = styleMatch[1];
                let value: string | number = styleMatch[2].trim().replace(/^['"]|['"]$/g, '');
                if (!isNaN(Number(value))) {
                    value = Number(value);
                }
                style[key] = value;
            }
        }
    }
    if (Object.keys(style).length > 0) {
        connection.style = style;
    }

    return {
        type: 'edge',
        id: `${source} ${connectionType} ${target}`,
        range: connection.range,
        data: connection
    };
}


export function parseMarkdown(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    const blockIdMatch = firstLine.match(/^([\w-]+):\s*\{/);
    const blockId = blockIdMatch ? blockIdMatch[1] : selectedDiagramId;

    let markdownContent = '';
    let inMarkdown = false;
    let nearValue: string | undefined;
    const style: D2Style = {};

    for (const line of lines) {
        const trimmed = line.trim();

        if (trimmed.includes('|md')) {
            inMarkdown = true;
            continue;
        }

        if (inMarkdown) {
            if (trimmed === '|') {
                inMarkdown = false;
                continue;
            }
            markdownContent += line + '\n';
        }

        // Parse near
        if (trimmed.startsWith('near:')) {
            nearValue = trimmed.replace('near:', '').trim();
        }

        // Parse styles
        if (trimmed.startsWith('style.')) {
            const styleMatch = trimmed.match(/^style\.([\w-]+):\s*(.+)/);
            if (styleMatch) {
                const key = styleMatch[1];
                let value: string | number = styleMatch[2].trim().replace(/^["']|["']$/g, '');

                // Convert numeric values
                if (!isNaN(Number(value))) {
                    value = Number(value);
                }

                style[key] = value;
            }
        }
    }

    const normalizedContent = dedent(markdownContent);

    const markdown: D2MarkdownBlock = {
        id: blockId,
        content: normalizedContent.trim(),
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: lines[lines.length - 1].length }
        }
    };

    if (nearValue) {
        markdown.near = nearValue;
    }

    if (Object.keys(style).length > 0) {
        markdown.style = style;
    }

    return {
        type: 'markdown',
        id: blockId,
        range: markdown.range,
        data: markdown
    };
}
