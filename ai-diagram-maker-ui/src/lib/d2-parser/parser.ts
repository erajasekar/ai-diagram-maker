/**
 * D2 Parser - Extracts element information from highlighted D2 code
 */

import type { D2Element, D2ElementType, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from './types';

/**
 * Parses a highlighted D2 code block and determines its type
 */
export function parseD2Element(
    code: string,
    startLine: number,
    endLine: number,
    selectedDiagramId: string,
    // optional diagram type hint (e.g. 'erd') - may be used by parsers in future
    diagramType?: string
): D2Element | null {
    const lines = code.split('\n');
    const elementLines = lines.slice(startLine, endLine + 1);
    const elementCode = elementLines.join('\n');

    // Determine element type based on selectedDiagramId and code structure
    const elementType = determineElementType(elementCode, selectedDiagramId);

    if (!elementType) {
        return null;
    }

    switch (elementType) {
        case 'field':
            return parseField(elementCode, startLine, endLine, selectedDiagramId);
        case 'node':
            return parseNode(elementCode, startLine, endLine, selectedDiagramId);
        case 'edge':
            return parseEdge(elementCode, startLine, endLine, selectedDiagramId);
        case 'markdown':
            return parseMarkdown(elementCode, startLine, endLine, selectedDiagramId);
        default:
            return null;
    }
}

/**
 * Determines the type of D2 element based on code structure
 */
function determineElementType(code: string, selectedDiagramId: string): D2ElementType | null {
    // If the selected diagram id itself contains an edge indicator, prefer edge
    if (selectedDiagramId.includes('->') || selectedDiagramId.includes('<-') || selectedDiagramId.includes('<->') || selectedDiagramId.includes('--')) {
        return 'edge';
    }

    // Check if it's a field (contains ::)
    if (selectedDiagramId.includes('::')) {
        return 'field';
    }

    // Check if it's an edge within the code (fallback)
    if (code.includes('->') || code.includes('<-') || code.includes('<->') || code.includes('--')) {
        return 'edge';
    }

    // Check if it's markdown (contains |md)
    if (code.includes('|md')) {
        return 'markdown';
    }

    // Check if it's a node (has braces or is a simple declaration)
    if (code.includes('{') || code.trim().match(/^[\w-]+:\s*\w+/)) {
        return 'node';
    }

    return 'unknown';
}

/**
 * Parses a field element
 */
function parseField(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const parts = selectedDiagramId.split('::');
    const parentId = parts[0];
    const fieldName = parts[1];

    // Parse field line: +fieldName: type  OR  +method(): returnType
    // Support visibility prefixes: +, -, # and optional method parentheses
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

    // Parse constraint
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
 * Parses a node element
 */
function parseNode(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    // Extract node ID and inline label
    // Matches: "Start: {" or "Start: label {" or "Start: label"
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

    // Set inline label if found (e.g., "Start: new {")
    if (inlineLabel && inlineLabel !== nodeId) {
        node.label = inlineLabel;
        node.labelExplicit = true;
    }

    // Parse node properties
    const style: D2Style = {};
    const fields: D2Field[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Parse shape
        if (line.startsWith('shape:')) {
            node.shape = line.replace('shape:', '').trim();
        }

        // Parse label
        else if (line.startsWith('label:') && !line.includes('|md')) {
            node.label = line.replace('label:', '').trim().replace(/^["']|["']$/g, '');
            node.labelExplicit = true;
        }

        // Parse near
        else if (line.startsWith('near:')) {
            node.near = line.replace('near:', '').trim();
        }

        // Parse styles
        else if (line.startsWith('style.')) {
            const styleMatch = line.match(/^style\.([\w-]+):\s*(.+)/);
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

        // Parse fields (for sql_table and class diagrams with +/- prefixes)
        // Match: fieldName: type OR +fieldName: type OR +method(): returnType
        else if (line.match(/^[+\-#]?[\w-]+[:()]/)) {
            // Skip comment lines and section headers
            if (line.startsWith('#') || line.startsWith('//')) {
                continue;
            }

            // Match field/method patterns: +userId: string OR +login(): bool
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

    // If no label was set (neither inline nor explicit), use the node ID as the label
    // This matches D2 behavior where the node ID is displayed when no label is provided
    if (!node.label) {
        node.label = nodeId;
        node.labelExplicit = false;
    }

    return {
        type: 'node',
        id: nodeId,
        range: node.range,
        data: node
    };
}

/**
 * Parses an edge/connection element
 */
function parseEdge(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    // Parse edge: source -> target: "label" { ... }
    // Support: --, ->, -->, <-, <--, <->
    const edgeMatch = firstLine.match(/^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*"([^"]*)")?/);
    if (!edgeMatch) {
        return null;
    }

    const source = edgeMatch[1];
    let connectionType = edgeMatch[2];
    const target = edgeMatch[3];
    const label = edgeMatch[4];

    // Normalize double forward/backward to forward
    if (connectionType === '-->' || connectionType === '<--') {
        connectionType = '->';
    }

    const connection: D2Connection = {
        source,
        target,
        connectionType: connectionType as import('./constants').D2ConnectionType,
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: lines[lines.length - 1].length }
        }
    };

    if (label) {
        connection.label = label;
    }

    // Parse styles (ensure only one style block per edge, and extract stroke-width)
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
                // Convert numeric values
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

/**
 * Parses a markdown block element
 */
function parseMarkdown(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    // Extract markdown block ID
    const blockIdMatch = firstLine.match(/^([\w-]+):\s*\{/);
    const blockId = blockIdMatch ? blockIdMatch[1] : selectedDiagramId;

    // Extract markdown content between |md and |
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

    // Normalize indentation in markdown content: remove common leading spaces
    function dedent(text: string) {
        const lines = text.replace(/\t/g, '    ').split('\n');
        // Remove empty leading/trailing lines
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
