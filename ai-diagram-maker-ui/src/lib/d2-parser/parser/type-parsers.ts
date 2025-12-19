
import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from '../types';
import type { D2ConnectionType } from '../constants';
import { dedent } from './helpers';
import { sanitizeForCompare } from '../extractor';
import { DEFAULT_D2_STYLES } from '@/lib/d2-parser/constants';

// Regex patterns for parsing D2 elements
const FIELD_PATTERN_REGEX = /^\s*([+\-#])?([\w-]+)(\(\))?:\s*([^\{]+)(?:\s*\{([^}]+)\})?/;
const CONSTRAINT_PATTERN_REGEX = /constraint:\s*([\w-]+)/;
const STYLE_PROPERTY_REGEX = /style\.([\w-]+):\s*(?:"([^"]+)"|'([^']+)'|([^,}\n]+))/g;
const NODE_ID_PATTERN_REGEX = /^([\w-]+):\s*([^{]+)?\s*(\{|$)/;
const NESTED_BLOCK_PATTERN_REGEX = /\w+:\s*[^{]*\{[^}]*\w+:\s*[^{]*\{/;
const STYLE_MATCH_REGEX = /^style\.([\w-]+):\s*(.+)/;

// Helper to parse inline style/constraint block content
function parseInlineConstraint(str: string | undefined): { constraint?: string; style?: D2Style } {
    const out: { constraint?: string; style?: D2Style } = {};
    if (!str) return out;
    const s = str;
    const cMatch = s.match(CONSTRAINT_PATTERN_REGEX);
    if (cMatch) out.constraint = cMatch[1];
    const style: D2Style = {};
    const styleRegex = STYLE_PROPERTY_REGEX;
    let m: RegExpExecArray | null;
    while ((m = styleRegex.exec(s)) !== null) {
        const key = m[1];
        const value = (m[2] || m[3] || m[4] || '').trim();
        if (value !== '') {
            const num = Number(value);
            (style as Record<string, string | number>)[key] = isNaN(num) ? value : num;
        }
    }
    if (Object.keys(style).length > 0) out.style = style;
    return out;
}

export function parseField(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const parts = selectedDiagramId.split('::');
    const parentId = parts[0];
    const fieldName = parts[1];

    // If code contains multiple lines, try to find the specific field line inside the block
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const m = trimmed.match(FIELD_PATTERN_REGEX);
        if (m) {
            const name = m[2];
            if (sanitizeForCompare(name) === sanitizeForCompare(fieldName)) {
                // use this match to build field
                const visibility = m[1] || '';
                const baseName = name.trim();
                const isMethod = m[3] === '()';
                const typeStr = m[4].trim();
                const constraintStr = m[5]?.trim();

                const parsed = parseInlineConstraint(constraintStr);

                const absLine = startLine + i;
                const field: D2Field = {
                    name: visibility + baseName + (isMethod ? '()' : ''),
                    type: typeStr,
                    range: {
                        start: { line: absLine, column: 0 },
                        end: { line: absLine, column: lines[i].length }
                    }
                };


                if (parsed.constraint) field.constraint = parsed.constraint;
                // Preserve whether the original source included a style block for this field.
                if (parsed.style) {
                    field.style = parsed.style;
                    (field as unknown as Record<string, unknown>).__hadStyle = true;
                } else {
                    (field as unknown as Record<string, unknown>).__hadStyle = false;
                }

                return {
                    type: 'field',
                    id: `${parentId}::${fieldName}`,
                    range: field.range,
                    data: field
                };
            }
        }
    }

    // Fallback: try to parse first matching field-like line
    const fallbackMatch = code.match(FIELD_PATTERN_REGEX);
    if (!fallbackMatch) {
        return null;
    }
    const visibility = fallbackMatch[1] || '';
    const baseName = fallbackMatch[2].trim();
    const isMethod = fallbackMatch[3] === '()';
    const typeStr = fallbackMatch[4].trim();
    const constraintStr = fallbackMatch[5]?.trim();
    const parsed = parseInlineConstraint(constraintStr);
    const field: D2Field = {
        name: visibility + baseName + (isMethod ? '()' : ''),
        type: typeStr,
        range: {
            start: { line: startLine, column: 0 },
            end: { line: endLine, column: code.length }
        }
    };
    if (parsed.constraint) field.constraint = parsed.constraint;
    if (parsed.style) field.style = parsed.style;
    if (!field.style) field.style = {};
    if (!field.style.fill) field.style.fill = DEFAULT_D2_STYLES.fill;
    if (!field.style.stroke) field.style.stroke = DEFAULT_D2_STYLES.stroke;
    if (!field.style['stroke-width']) field.style['stroke-width'] = DEFAULT_D2_STYLES.strokeWidth;

    return {
        type: 'field',
        id: `${parentId}::${fieldName}`,
        range: field.range,
        data: field
    };
}

/**
 * Extract all nested child blocks inside a layer node and return them as minimal D2Node objects
 * For ER diagrams (sql_table shape), also extracts simple field declarations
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

        // Skip comments, shape, style, label declarations
        if (trimmed.startsWith('#') || trimmed.startsWith('//') ||
            trimmed.startsWith('shape:') || trimmed.startsWith('style.') ||
            trimmed.startsWith('label:') || trimmed.startsWith('near:') ||
            trimmed === '' || trimmed === '|' || trimmed.includes('|md')) {
            continue;
        }

        // Detect simple field declarations (e.g., `id: int {constraint: primary_key}`)
        const fieldMatch = trimmed.match(/^([+\-#])?([\w-]+)(\(\))?:\s*([^{]+)(?:\s*\{([^}]+)\})?$/);
        if (fieldMatch && depth === 1) {
            const visibility = fieldMatch[1] || '';
            const fieldName = fieldMatch[2].trim();
            const isMethod = fieldMatch[3] === '()';
            const fieldType = fieldMatch[4].trim();
            const constraintStr = fieldMatch[5]?.trim();

            const childStartLine = parentStartLine + i;

            const style: D2Style = {};
            let constraint: string | undefined;
            let hadInlineStyle = false;

            // Parse constraint and style from inline block
            if (constraintStr) {
                const parsed = parseInlineConstraint(constraintStr);
                constraint = parsed.constraint;
                if (parsed.style) {
                    Object.assign(style, parsed.style);
                    hadInlineStyle = true;
                }
            }

            const fieldNode: D2Node = {
                id: fieldName,
                label: visibility + fieldName + (isMethod ? '()' : ''),
                labelExplicit: true,
                range: {
                    start: { line: childStartLine, column: 0 },
                    end: { line: childStartLine, column: line.length }
                },
                style: style
            };

            // Mark whether this field originally had a style block in the source.
            (fieldNode as unknown as Record<string, unknown>).__hadStyle = hadInlineStyle;

            // Store field metadata (type and constraint) in a way compatible with D2Node
            // We'll use a custom property for this
            (fieldNode as unknown as Record<string, unknown>).fieldType = fieldType;
            if (constraint) {
                (fieldNode as unknown as Record<string, unknown>).constraint = constraint;
            }

            children.push(fieldNode);
            continue;
        }

        // Detect start of a nested child block (e.g., `ui: User Interface {` or `account_ops: {`)
        const startMatch = trimmed.match(NODE_ID_PATTERN_REGEX);
        if (!startMatch) continue;

        const childId = startMatch[1];
        const inlineLabel = startMatch[2]?.trim();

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
                const styleMatch = t.match(STYLE_MATCH_REGEX);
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
    const hasNestedBlock = NESTED_BLOCK_PATTERN_REGEX.test(singleLineCode);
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
                const idMatch = trimmed.match(NODE_ID_PATTERN_REGEX);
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
                const styleMatch = trimmed.match(STYLE_MATCH_REGEX);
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

    const nodeIdMatch = firstLine.match(NODE_ID_PATTERN_REGEX);
    if (!nodeIdMatch) {
        // For sequence diagrams, if the code is an edge line but we're trying to parse a node,
        // create a synthetic node (this happens when clicking on a node that only appears in edges)
        if (diagramType === 'sequence') {
            console.log('🔧 Creating synthetic node for sequence diagram:', selectedDiagramId);
            const syntheticNode: D2Node = {
                id: selectedDiagramId,
                label: selectedDiagramId,
                labelExplicit: true,
                shape: 'rectangle',
                style: { fill: DEFAULT_D2_STYLES.fill, stroke: DEFAULT_D2_STYLES.stroke, 'stroke-width': DEFAULT_D2_STYLES.strokeWidth },
                range: {
                    start: { line: startLine, column: 0 },
                    end: { line: endLine, column: lines[lines.length - 1].length }
                }
            };

            return {
                type: 'node',
                id: selectedDiagramId,
                range: syntheticNode.range,
                data: syntheticNode
            };
        }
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
            if (nested.length > 0) {
                node.nestedChildren = nested;
            }
        } catch {
            // don't block parsing on nested extraction errors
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

        else if (line.startsWith('label:') && line.includes('|md')) {
            // Collect multiline markdown for label: |md blocks
            const mdLines: string[] = [];
            // Move to following lines
            let j = i + 1;
            for (; j < lines.length; j++) {
                const t = lines[j].trim();
                if (t === '|') {
                    break;
                }
                mdLines.push(lines[j]);
            }
            if (mdLines.length > 0) {
                node.markdownContent = dedent(mdLines.join('\n')).trim();
            }
            // Advance iterator to the end of md block
            if (j > i) i = j;
        }

        else if (line.startsWith('label:') && !line.includes('|md')) {
            node.label = line.replace('label:', '').trim().replace(/^['"]|['"]$/g, '');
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


    // For flowchart diagrams, set default stroke color to black if not set
    if (diagramType === 'flowchart') {
        if (!style.stroke || style.stroke === '') {
            style.stroke = DEFAULT_D2_STYLES.stroke;
        }
    }
    if (Object.keys(style).length > 0) {
        node.style = style;
    }

    if (fields.length > 0) {
        node.fields = fields;
    }
    if (diagramType === 'erd') {
        const defaultFill = DEFAULT_D2_STYLES.fill;
        const defaultStroke = DEFAULT_D2_STYLES.stroke;
        const defaultStrokeWidth = DEFAULT_D2_STYLES.strokeWidth;


        if (node.fields && node.fields.length > 0) {
            for (const f of node.fields) {
                if (!f.style) f.style = {};
                if (f.style.fill === undefined || f.style.fill === null) f.style.fill = node.style ? node.style.fill : defaultFill;
                if (f.style.stroke === undefined || f.style.stroke === null) f.style.stroke = node.style ? node.style.stroke : defaultStroke;
                if (f.style['stroke-width'] === undefined || f.style['stroke-width'] === null) f.style['stroke-width'] = defaultStrokeWidth;
            }
        }

        if (node.innerStyle) {
            if (node.innerStyle.fill === undefined || node.innerStyle.fill === null) node.innerStyle.fill = defaultFill;
            if (node.innerStyle.stroke === undefined || node.innerStyle.stroke === null) node.innerStyle.stroke = defaultStroke;
            if (node.innerStyle['stroke-width'] === undefined || node.innerStyle['stroke-width'] === null) node.innerStyle['stroke-width'] = defaultStrokeWidth;
        }
    }

    if (!node.label) {
        node.label = nodeId;
        node.labelExplicit = false;
    }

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

export function parseEdge(code: string, startLine: number, endLine: number, selectedDiagramId: string, diagramType?: string): D2Element | null {
    const lines = code.split('\n');
    const firstLine = lines[0].trim();

    // Enhanced regex to handle both quoted and unquoted labels in sequence diagrams
    // Matches: source (arrow) target: "label" OR source (arrow) target: label
    // Updated to exclude trailing { from the label
    const edgeMatch = firstLine.match(/^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*(?:"([^"]*)"|'([^']*)'|([^{]+?)))?(?:\s*\{)?/);
    if (!edgeMatch) {
        return null;
    }

    const source = edgeMatch[1];
    let connectionType = edgeMatch[2];
    const target = edgeMatch[3];
    // Try to get label from quoted string first (group 4 or 5), then fall back to unquoted (group 6)
    let label = edgeMatch[4] || edgeMatch[5] || edgeMatch[6];
    // Trim the label and remove any trailing whitespace or {
    if (label) {
        label = label.trim().replace(/\s*\{?\s*$/, '');
    }

    if (connectionType === '-->' || connectionType === '<--') {
        connectionType = '->';
    }

    const connection: D2Connection = {
        source,
        target,
        connectionType: connectionType as D2ConnectionType,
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
    // Apply ERD defaults for edges
    if (!connection.style) connection.style = {};
    if (diagramType === 'erd') {
        if (!connection.style.stroke) connection.style.stroke = DEFAULT_D2_STYLES.stroke;
        if (!connection.style['stroke-width']) connection.style['stroke-width'] = DEFAULT_D2_STYLES.strokeWidth;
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
