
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
 * Extract all nested child blocks inside a layer node and return them as minimal D2Node objects
 */
function extractNestedChildren(code: string, parentStartLine: number): D2Node[] {
    const lines = code.split('\n');
    const children: D2Node[] = [];

    let depth = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Update depth based on braces in this line first so we only match nested children
        const opens = (line.match(/\{/g) || []).length;
        const closes = (line.match(/\}/g) || []).length;
        depth += opens - closes;

        // Skip the top-level declaration line (i === 0) and only consider starts inside the parent block
        if (i === 0 || depth < 1) continue;

        // Detect start of a nested child block (e.g., `ui: User Interface {` or `account_ops: {`)
        const startMatch = trimmed.match(/^([\w-]+):\s*([^\{]+)?\s*\{/);
        if (!startMatch) continue;

        const childId = startMatch[1];
        const inlineLabel = startMatch[2]?.trim();
        if (process.env.NODE_ENV === 'development') {
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: extractNestedChildren found start at', i, 'line:', trimmed, 'childId:', childId, 'inlineLabel:', inlineLabel);
        }

        // Find end of this child block by tracking brace depth (use separate childDepth variable)
        let childDepth = 1;
        let j = i + 1;
        for (; j < lines.length; j++) {
            const l = lines[j];
            if (l.includes('{')) childDepth++;
            if (l.includes('}')) {
                childDepth--;
                if (childDepth === 0) break;
            }
        }
        if (process.env.NODE_ENV === 'development') {
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: extractNestedChildren child', childId, 'endIndex:', j, 'childLinesCount:', j - i + 1);
        }

        const childStartLine = parentStartLine + i;
        const childEndLine = parentStartLine + j;
        const childLines = lines.slice(i, j + 1);

        const childNode: D2Node = {
            id: childId,
            range: {
                start: { line: childStartLine, column: 0 },
                end: { line: childEndLine, column: childLines[childLines.length - 1].length }
            }
        };

        if (inlineLabel && inlineLabel !== childId) {
            childNode.label = inlineLabel;
            childNode.labelExplicit = true;
        }

        // parse child's properties
        let inMarkdown = false;
        const mdLines: string[] = [];
        const style: D2Style = {};

        for (const cl of childLines) {
            const t = cl.trim();
            if (t.includes('|md')) {
                inMarkdown = true;
                continue;
            }
            if (inMarkdown) {
                if (t === '|') {
                    inMarkdown = false;
                    continue;
                }
                mdLines.push(cl);
                continue;
            }
            if (t.startsWith('shape:')) {
                childNode.shape = t.replace('shape:', '').trim();
            }
            if (t.startsWith('label:') && !t.includes('|md')) {
                childNode.label = t.replace('label:', '').trim().replace(/^['\"]|['\"]$/g, '');
                childNode.labelExplicit = true;
            }
            if (t.startsWith('style.')) {
                const styleMatch = t.match(/^style\.([\w-]+):\s*(.+)/);
                if (styleMatch) {
                    const key = styleMatch[1];
                    let value: string | number = styleMatch[2].trim().replace(/^['\"]|['\"]$/g, '');
                    if (!isNaN(Number(value))) value = Number(value);
                    style[key] = value;
                }
            }
        }

        if (Object.keys(style).length > 0) {
            childNode.style = style;
        }

        if (mdLines.length > 0) {
            childNode.markdownContent = dedent(mdLines.join('\n')).trim();
        }

        children.push(childNode);

        if (process.env.NODE_ENV === 'development') {
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: extractNestedChildren pushed child', childNode.id, 'range:', childNode.range, 'shape:', childNode.shape, 'style:', childNode.style ? Object.keys(childNode.style) : undefined);
        }
        // advance index to end of child block
        i = j;
    }

    return children;
}

/**
 * Checks if this is a layer diagram node with nested children
 */
function isLayerNode(code: string): boolean {
    // Look for nested blocks with their own properties
    // Use replace to handle newlines instead of the 's' flag
    const singleLineCode = code.replace(/\n/g, ' ');
    const hasNestedBlock = /\w+:\s*[^{]*\{[^}]*\w+:\s*[^{]*\{/.test(singleLineCode);
    return hasNestedBlock;
}

/**
 * Extracts inner node properties from a layer diagram node
 */
function extractInnerLayerProperties(code: string): { innerId?: string; innerShape?: string; innerStyle: D2Style; markdownContent?: string } {
    const innerStyle: D2Style = {};
    let innerShape: string | undefined;
    let markdownContent: string | undefined;
    let innerId: string | undefined;

    const lines = code.split('\n');
    let inNestedBlock = false;
    let nestedLevel = 0;
    let inMarkdownBlock = false;
    const markdownLines: string[] = [];

    for (const line of lines) {
        const trimmed = line.trim();

        // Track nested block level
        if (trimmed.includes('{')) {
            nestedLevel++;
            if (nestedLevel > 1) {
                inNestedBlock = true;
            }
        }

        if (inNestedBlock) {
            // Capture nested block id (e.g., `ui: User Interface {`)
            if (!innerId) {
                const idMatch = trimmed.match(/^([\w-]+):\s*([^\{]+)?\s*(\{|$)/);
                if (idMatch) {
                    innerId = idMatch[1];
                }
            }
            // Check for markdown content
            if (trimmed.includes('|md')) {
                inMarkdownBlock = true;
                continue;
            }

            if (inMarkdownBlock) {
                if (trimmed === '|') {
                    inMarkdownBlock = false;
                    continue;
                }
                markdownLines.push(line);
            }

            // Extract inner shape
            if (trimmed.startsWith('shape:')) {
                innerShape = trimmed.replace('shape:', '').trim();
            }

            // Extract inner styles
            if (trimmed.startsWith('style.')) {
                const styleMatch = trimmed.match(/^style\.([\w-]+):\s*(.+)/);
                if (styleMatch) {
                    const key = styleMatch[1];
                    let value: string | number = styleMatch[2].trim().replace(/^["']|["']$/g, '');
                    if (!isNaN(Number(value))) {
                        value = Number(value);
                    }
                    innerStyle[key] = value;
                }
            }
        }

        if (trimmed.includes('}')) {
            nestedLevel--;
            if (nestedLevel <= 1) {
                inNestedBlock = false;
            }
        }
    }

    if (markdownLines.length > 0) {
        markdownContent = dedent(markdownLines.join('\n')).trim();
    }

    return { innerId, innerShape, innerStyle, markdownContent };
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

    // Check if this is a layer node
    const isLayer = isLayerNode(code);
    if (isLayer) {
        node.isLayerNode = true;
        const innerProps = extractInnerLayerProperties(code);
        if (innerProps.innerShape) {
            node.innerShape = innerProps.innerShape;
        }
        if (innerProps.innerId) {
            node.innerId = innerProps.innerId;
        }
        if (Object.keys(innerProps.innerStyle).length > 0) {
            node.innerStyle = innerProps.innerStyle;
        }
        if (innerProps.markdownContent) {
            node.markdownContent = innerProps.markdownContent;
        }
        // Extract all nested child blocks into `nestedChildren` for richer editing
        try {
            const nested = extractNestedChildren(code, startLine);
            if (process.env.NODE_ENV === 'development') {
                // eslint-disable-next-line no-console
                console.debug('PARSER_DEBUG: extractNestedChildren result for', nodeId, '-> count:', nested.length, 'children:', nested);
            }
            if (nested.length > 0) {
                node.nestedChildren = nested;
            }
        } catch (e) {
            // don't block parsing on nested extraction errors
            // eslint-disable-next-line no-console
            console.debug('PARSER_DEBUG: extractNestedChildren failed', e);
        }
    }

    const style: D2Style = {};
    const fields: D2Field[] = [];

    // For layer nodes, only parse outer-level styles (before any nested blocks)
    let inNestedBlock = false;
    let nestedDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Track nesting depth
        if (line.includes('{')) {
            nestedDepth++;
            if (isLayer && nestedDepth > 1) {
                inNestedBlock = true;
            }
        }

        if (line.includes('}')) {
            nestedDepth--;
            if (nestedDepth <= 1) {
                inNestedBlock = false;
            }
        }

        // Skip properties inside nested blocks for layer nodes
        if (isLayer && inNestedBlock) {
            continue;
        }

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
