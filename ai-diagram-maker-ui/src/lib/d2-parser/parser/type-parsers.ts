
import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from '../types';
import type { D2ConnectionType } from '../constants';
import { dedent } from './helpers';
import { sanitizeForCompare } from '../extractor';
import { DEFAULT_D2_STYLES, STYLE_PREFIX, SHAPE_PREFIX, LABEL_PREFIX, NEAR_PREFIX, MD_TOKEN, MD_END, COMMENT_HASH, COMMENT_SLASH } from '@/lib/d2-parser/constants';
import { FIELD_PATTERN_REGEX, FIELD_MATCH_FULL_REGEX, FIELD_LINE_REGEX, CONSTRAINT_PATTERN_REGEX, STYLE_PROPERTY_REGEX, NODE_ID_PATTERN_REGEX, NESTED_BLOCK_PATTERN_REGEX, EDGE_MATCH_COMPLEX_REGEX, ICON_VALUE_REGEX, TOPLEVEL_PIPE_LANG_CAPTURE_REGEX, LABEL_PIPE_LANG_CAPTURE_REGEX, BLOCK_ID_DECLARATION_REGEX } from '@/lib/d2-parser/parser/regex-constants';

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

/**
 * Parse style properties from lines starting with 'style.'
 */
function parseStyleFromLine(line: string): { key: string; value: string | number } | null {
    if (!line.startsWith('style.')) return null;

    // Use a more robust regex to capture quoted values and avoid trailing inline comments.
    const m = line.match(/^style\.([\w-]+):\s*(?:"([^"]+)"|'([^']+)'|([^,#\n}]+))/);
    if (!m) return null;

    const key = m[1];
    let rawValue = (m[2] || m[3] || m[4] || '').trim();
    // Strip trailing commas/braces/spaces
    rawValue = rawValue.replace(/[\s,}]+$/g, '');
    let value: string | number = rawValue;
    if (!isNaN(Number(value))) {
        value = Number(value);
    }
    return { key, value };
}

/**
 * Parse markdown content block (|md ... |)
 */
function parseMarkdownContent(lines: string[], startIndex: number): { content: string; endIndex: number } | null {
    const mdLines: string[] = [];
    let j = startIndex + 1;
    for (; j < lines.length; j++) {
        const t = lines[j].trim();
        if (t === MD_END) {
            break;
        }
        mdLines.push(lines[j]);
    }
    if (mdLines.length === 0) return null;
    return {
        content: dedent(mdLines.join('\n')).trim(),
        endIndex: j
    };
}

/**
 * Create a field object from parsed components
 */
function createFieldObject(visibility: string, baseName: string, methodParen: string | undefined, typeStr: string, range: { start: { line: number; column: number }; end: { line: number; column: number } }, constraintStr?: string): D2Field {
    const parsed = parseInlineConstraint(constraintStr);
    const methodSuffix = methodParen || '';
    const field: D2Field = {
        name: visibility + baseName + methodSuffix,
        type: typeStr,
        range
    };
    if (parsed.constraint) field.constraint = parsed.constraint;
    if (parsed.style) field.style = parsed.style;
    return field;
}

export function parseField(code: string, startLine: number, endLine: number, selectedDiagramId: string): D2Element | null {
    const parts = selectedDiagramId.split('::');
    const parentId = parts[0];
    const fieldName = parts[1];

    // Try to find the specific field line inside the block
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const m = trimmed.match(FIELD_PATTERN_REGEX);
        if (m && sanitizeForCompare(m[2]) === sanitizeForCompare(fieldName)) {
            const absLine = startLine + i;
            const methodParen = m[3] || undefined;
            const field = createFieldObject(
                m[1] || '',
                m[2].trim(),
                methodParen,
                m[4].trim(),
                { start: { line: absLine, column: 0 }, end: { line: absLine, column: lines[i].length } },
                m[5]?.trim()
            );

            // Preserve whether the original source included a style block
            (field as unknown as Record<string, unknown>).__hadStyle = !!field.style;

            return {
                type: 'field',
                id: `${parentId}::${fieldName}`,
                range: field.range,
                data: field
            };
        }
    }

    // Fallback: parse first matching field-like line
    const fallbackMatch = code.match(FIELD_PATTERN_REGEX);
    if (!fallbackMatch) return null;

    const methodParen = fallbackMatch[3] || undefined;
    const field = createFieldObject(
        fallbackMatch[1] || '',
        fallbackMatch[2].trim(),
        methodParen,
        fallbackMatch[4].trim(),
        { start: { line: startLine, column: 0 }, end: { line: endLine, column: code.length } },
        fallbackMatch[5]?.trim()
    );

    // Apply default styles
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
 * Create a field node from field match
 */
function createFieldNodeFromMatch(fieldMatch: RegExpMatchArray, fieldType: string, line: string, childStartLine: number, constraintStr?: string): D2Node {
    const visibility = fieldMatch[1] || '';
    const fieldName = fieldMatch[2].trim();
    let constraint: string | undefined;
    const style: D2Style = {};
    let hadInlineStyle = false;

    if (constraintStr) {
        const parsed = parseInlineConstraint(constraintStr);
        constraint = parsed.constraint;
        if (parsed.style) {
            Object.assign(style, parsed.style);
            hadInlineStyle = true;
        }
    }

    const methodParen = fieldMatch[3] || '';
    const fieldNode: D2Node = {
        id: fieldName,
        label: visibility + fieldName + methodParen,
        labelExplicit: true,
        range: {
            start: { line: childStartLine, column: 0 },
            end: { line: childStartLine, column: line.length }
        },
        style: style
    };

    (fieldNode as unknown as Record<string, unknown>).__hadStyle = hadInlineStyle;
    (fieldNode as unknown as Record<string, unknown>).fieldType = fieldType;
    if (constraint) {
        (fieldNode as unknown as Record<string, unknown>).constraint = constraint;
    }

    return fieldNode;
}

/**
 * Parse child node properties from child lines
 */
function parseChildNodeProperties(childLines: string[]): { shape?: string; icon?: string; label?: string; labelExplicit?: boolean; style: D2Style; markdownContent?: string } {
    const result: { shape?: string; icon?: string; label?: string; labelExplicit?: boolean; style: D2Style; markdownContent?: string } = { style: {} };
    let inMarkdown = false;
    const mdLines: string[] = [];

    for (const cl of childLines) {
        const t = cl.trim();

        if (t.includes(MD_TOKEN)) {
            inMarkdown = true;
            continue;
        }

        if (inMarkdown) {
            if (t === MD_END) {
                inMarkdown = false;
                continue;
            }
            mdLines.push(cl);
            continue;
        }

        if (t.startsWith(SHAPE_PREFIX)) {
            result.shape = t.replace(SHAPE_PREFIX, '').trim();
        } else if (t.startsWith('icon:')) {
            const iconMatch = t.match(ICON_VALUE_REGEX);
            if (iconMatch) {
                result.icon = iconMatch[1] || iconMatch[2] || iconMatch[3] || '';
            }
        } else if (t.startsWith(LABEL_PREFIX) && !t.includes(MD_TOKEN)) {
            result.label = t.replace(LABEL_PREFIX, '').trim().replace(/^['"]|['"]$/g, '');
            result.labelExplicit = true;
        } else if (t.startsWith(STYLE_PREFIX)) {
            const parsed = parseStyleFromLine(t);
            if (parsed) {
                result.style[parsed.key] = parsed.value;
            }
        }
    }

    if (mdLines.length > 0) {
        result.markdownContent = dedent(mdLines.join('\n')).trim();
    }

    return result;
}

/**
 * Extract all nested child blocks inside a layer node
 */
function extractNestedChildren(code: string, parentStartLine: number): D2Node[] {
    const lines = code.split('\n');
    const children: D2Node[] = [];
    let depth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Update depth
        const opens = (line.match(/\{/g) || []).length;
        const closes = (line.match(/\}/g) || []).length;
        depth += opens - closes;

        // Skip top-level or outside parent block
        if (i === 0 || depth < 1) continue;

        // Skip comments and property declarations
        if (trimmed.startsWith(COMMENT_HASH) || trimmed.startsWith(COMMENT_SLASH) ||
            trimmed.startsWith(SHAPE_PREFIX) || trimmed.startsWith(STYLE_PREFIX) ||
            trimmed.startsWith(LABEL_PREFIX) || trimmed.startsWith(NEAR_PREFIX) ||
            trimmed === '' || trimmed === MD_END || trimmed.includes(MD_TOKEN)) {
            continue;
        }

        // Handle field declarations
        const fieldMatch = trimmed.match(FIELD_MATCH_FULL_REGEX);
        if (fieldMatch && depth === 1) {
            const fieldNode = createFieldNodeFromMatch(
                fieldMatch,
                fieldMatch[4].trim(),
                line,
                parentStartLine + i,
                fieldMatch[5]?.trim()
            );
            children.push(fieldNode);
            continue;
        }

        // Handle nested child blocks
        const startMatch = trimmed.match(NODE_ID_PATTERN_REGEX);
        if (!startMatch) continue;

        // Find end of child block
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

        const childLines = lines.slice(i, j + 1);
        const childNode: D2Node = {
            id: startMatch[1],
            range: {
                start: { line: parentStartLine + i, column: 0 },
                end: { line: parentStartLine + j, column: childLines[childLines.length - 1].length }
            }
        };

        const inlineLabel = startMatch[2]?.trim();
        if (inlineLabel && inlineLabel !== childNode.id) {
            childNode.label = inlineLabel;
            childNode.labelExplicit = true;
        }

        // Parse child properties
        const props = parseChildNodeProperties(childLines);
        if (props.shape) childNode.shape = props.shape;
        if (props.icon) childNode.icon = props.icon;
        if (props.label) {
            childNode.label = props.label;
            childNode.labelExplicit = props.labelExplicit;
        }
        if (Object.keys(props.style).length > 0) childNode.style = props.style;
        if (props.markdownContent) childNode.markdownContent = props.markdownContent;

        children.push(childNode);
        i = j; // advance to end of child block
    }

    return children;
}

/**
 * Parse node properties from lines (for non-layer nodes)
 */
function parseNodePropertiesFromLines(lines: string[], startLine: number, isLayer: boolean): {
    shape?: string;
    label?: string;
    labelExplicit?: boolean;
    near?: string;
    icon?: string;
    markdownContent?: string;
    codeBlockLanguage?: string;
    style: D2Style;
    fields: D2Field[];
    lastMdBlockEnd: number;
} {
    const result: {
        shape?: string;
        label?: string;
        labelExplicit?: boolean;
        near?: string;
        icon?: string;
        markdownContent?: string;
        codeBlockLanguage?: string;
        style: D2Style;
        fields: D2Field[];
        lastMdBlockEnd: number;
    } = {
        style: {} as D2Style,
        fields: [] as D2Field[],
        lastMdBlockEnd: -1
    };

    let inNestedBlock = false;
    let nestedDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Top-level code block: first line is "id: |lang" (no braces, no "label:" prefix)
        if (i === 0 && TOPLEVEL_PIPE_LANG_CAPTURE_REGEX.test(line)) {
            const pipeMatch = line.match(TOPLEVEL_PIPE_LANG_CAPTURE_REGEX);
            if (pipeMatch) {
                const codeLang = pipeMatch[1];
                const codeResult = parseMarkdownContent(lines, 0);
                if (codeResult) {
                    result.markdownContent = codeResult.content;
                    result.codeBlockLanguage = codeLang;
                    result.lastMdBlockEnd = codeResult.endIndex;
                    i = codeResult.endIndex;
                }
            }
            continue;
        }

        // Track nesting depth for layer nodes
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

        if (line.startsWith(SHAPE_PREFIX)) {
            result.shape = line.replace(SHAPE_PREFIX, '').trim();
        } else if (line.startsWith('icon:')) {
            const iconMatch = line.match(ICON_VALUE_REGEX);
            if (iconMatch) {
                result.icon = iconMatch[1] || iconMatch[2] || iconMatch[3] || '';
            }
        } else if (line.startsWith(LABEL_PREFIX) && line.includes(MD_TOKEN)) {
            // Collect multiline markdown for label: |md blocks
            const mdResult = parseMarkdownContent(lines, i);
            if (mdResult) {
                result.markdownContent = mdResult.content;
                i = mdResult.endIndex;
                result.lastMdBlockEnd = i;
            }
        } else if (line.startsWith(LABEL_PREFIX) && line.includes('|') && !line.includes(MD_TOKEN)) {
            // Code block: label: |go, label: |python, etc.
            const pipeMatch = line.match(LABEL_PIPE_LANG_CAPTURE_REGEX);
            if (pipeMatch) {
                const codeLang = pipeMatch[1];
                const codeResult = parseMarkdownContent(lines, i);
                if (codeResult) {
                    result.markdownContent = codeResult.content;
                    result.codeBlockLanguage = codeLang;
                    i = codeResult.endIndex;
                    result.lastMdBlockEnd = i;
                }
            }
        } else if (line.startsWith(LABEL_PREFIX) && !line.includes(MD_TOKEN)) {
            result.label = line.replace(LABEL_PREFIX, '').trim().replace(/^['"]|['"]$/g, '');
            result.labelExplicit = true;
        } else if (line.startsWith('near:')) {
            result.near = line.replace(NEAR_PREFIX, '').trim();
        } else if (line.startsWith('style.')) {
            const parsed = parseStyleFromLine(line);
            if (parsed) {
                result.style[parsed.key] = parsed.value;
            }
        } else if (FIELD_LINE_REGEX.test(line)) {
            if (line.startsWith('#') || line.startsWith('//')) {
                continue;
            }
            const fieldMatch = line.match(FIELD_MATCH_FULL_REGEX);
            if (fieldMatch && !line.includes('shape:') && !line.includes('label:') && !line.includes('near:')) {
                const methodParen = fieldMatch[3] || undefined;
                const field = createFieldObject(
                    fieldMatch[1] || '',
                    fieldMatch[2].trim(),
                    methodParen,
                    fieldMatch[4].trim(),
                    {
                        start: { line: startLine + i, column: 0 },
                        end: { line: startLine + i, column: line.length }
                    },
                    fieldMatch[5]?.trim()
                );
                result.fields.push(field);
            }
        }
    }

    return result;
}

/**
 * Apply diagram-type-specific defaults to node
 */
function applyDiagramTypeDefaults(node: D2Node, diagramType?: string): void {
    // Apply flowchart defaults
    if (diagramType === 'flowchart') {
        if (!node.style) node.style = {};
        if (!node.style.stroke || node.style.stroke === '') {
            node.style.stroke = DEFAULT_D2_STYLES.stroke;
        }
    }

    // Apply ERD defaults
    if (diagramType === 'erd') {
        const defaultFill = DEFAULT_D2_STYLES.fill;
        const defaultStroke = DEFAULT_D2_STYLES.stroke;
        const defaultStrokeWidth = DEFAULT_D2_STYLES.strokeWidth;

        if (node.fields && node.fields.length > 0) {
            for (const f of node.fields) {
                if (!f.style) f.style = {};
                if (f.style.fill === undefined || f.style.fill === null) f.style.fill = node.style?.fill ?? defaultFill;
                if (f.style.stroke === undefined || f.style.stroke === null) f.style.stroke = node.style?.stroke ?? defaultStroke;
                if (f.style['stroke-width'] === undefined || f.style['stroke-width'] === null) f.style['stroke-width'] = defaultStrokeWidth;
            }
        }

        if (node.innerStyle) {
            if (node.innerStyle.fill === undefined || node.innerStyle.fill === null) node.innerStyle.fill = defaultFill;
            if (node.innerStyle.stroke === undefined || node.innerStyle.stroke === null) node.innerStyle.stroke = defaultStroke;
            if (node.innerStyle['stroke-width'] === undefined || node.innerStyle['stroke-width'] === null) node.innerStyle['stroke-width'] = defaultStrokeWidth;
        }
    }

    // Apply sequence defaults
    if (diagramType === 'sequence' && (!node.shape || node.shape === '')) {
        node.shape = 'rectangle';
    }
}

/**
 * Checks if this is a layer diagram node with nested children
 */
function isLayerNode(code: string): boolean {
    // Look for nested blocks with their own properties
    // Use replace to handle newlines instead of the 's' flag
    const singleLineCode = code.replace(/\n/g, ' ');
    return NESTED_BLOCK_PATTERN_REGEX.test(singleLineCode);
}

/**
 * Extracts inner node properties from a layer diagram node
 */
function extractInnerLayerProperties(code: string): { innerId?: string; innerShape?: string; innerStyle: D2Style; markdownContent?: string } {
    const innerStyle: D2Style = {};
    let innerShape: string | undefined;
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
            if (nestedLevel > 1) inNestedBlock = true;
        }

        if (inNestedBlock) {
            if (!innerId) {
                const idMatch = trimmed.match(NODE_ID_PATTERN_REGEX);
                if (idMatch) innerId = idMatch[1];
            }

            if (trimmed.includes(MD_TOKEN)) {
                inMarkdownBlock = true;
                continue;
            }

            if (inMarkdownBlock) {
                if (trimmed === MD_END) {
                    inMarkdownBlock = false;
                    continue;
                }
                markdownLines.push(line);
            } else if (trimmed.startsWith('shape:')) {
                innerShape = trimmed.replace(SHAPE_PREFIX, '').trim();
            } else if (trimmed.startsWith('style.')) {
                const parsed = parseStyleFromLine(trimmed);
                if (parsed) innerStyle[parsed.key] = parsed.value;
            }
        }

        if (trimmed.includes('}')) {
            nestedLevel--;
            if (nestedLevel <= 1) inNestedBlock = false;
        }
    }

    return {
        innerId,
        innerShape,
        innerStyle,
        markdownContent: markdownLines.length > 0 ? dedent(markdownLines.join('\n')).trim() : undefined
    };
}

/**
 * Parse the node header (id and optional inline label) and build base D2Node
 */
function parseNodeHeader(lines: string[], startLine: number, endLine: number): { nodeId: string; node: D2Node } | null {
    const firstLine = lines[0].trim();
    const nodeIdMatch = firstLine.match(NODE_ID_PATTERN_REGEX);
    if (!nodeIdMatch) return null;

    const nodeId = nodeIdMatch[1];
    let inlineLabel = nodeIdMatch[2]?.trim();
    if (inlineLabel && (inlineLabel.startsWith('"') && inlineLabel.endsWith('"') || inlineLabel.startsWith("'") && inlineLabel.endsWith("'"))) {
        inlineLabel = inlineLabel.slice(1, -1);
    }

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

    return { nodeId, node };
}

/**
 * Handle layer-specific extraction (inner properties and nested children)
 */
function handleLayerNodeExtras(node: D2Node, code: string, startLine: number): void {
    node.isLayerNode = true;
    const innerProps = extractInnerLayerProperties(code);
    if (innerProps.innerShape) node.innerShape = innerProps.innerShape;
    if (innerProps.innerId) node.innerId = innerProps.innerId;
    if (Object.keys(innerProps.innerStyle).length > 0) node.innerStyle = innerProps.innerStyle;
    // Do NOT assign innerProps.markdownContent to the parent - that comes from a nested
    // child and would incorrectly show "Edit Markdown" for parent nodes. Parent label
    // comes from inline declaration (e.g. business: Business Logic Layer) or parent-level
    // label: property, set by parseNodePropertiesFromLines/applyNodeProps.

    try {
        const nested = extractNestedChildren(code, startLine);
        if (nested.length > 0) node.nestedChildren = nested;
    } catch {
        // don't block parsing on nested extraction errors
    }
}

/**
 * Apply parsed properties from `parseNodePropertiesFromLines` onto the node
 */
function applyNodeProps(node: D2Node, props: ReturnType<typeof parseNodePropertiesFromLines>): void {
    if (props.shape) node.shape = props.shape;
    if (props.icon) node.icon = props.icon;
    if (props.label) {
        node.label = props.label;
        node.labelExplicit = props.labelExplicit;
    }
    if (props.near) node.near = props.near;
    if (props.markdownContent) node.markdownContent = props.markdownContent;
    if (props.codeBlockLanguage) node.codeBlockLanguage = props.codeBlockLanguage;
    if (Object.keys(props.style).length > 0) node.style = props.style;
    if (props.fields.length > 0) node.fields = props.fields;
}

/**
 * Finalize node defaults and ensure label exists
 */
function finalizeNode(node: D2Node, nodeId: string, diagramType?: string): void {
    applyDiagramTypeDefaults(node, diagramType);
    if (!node.label) {
        node.label = nodeId;
        node.labelExplicit = false;
    }
}

/**
 * Parses a D2 node element
 */
export function parseNode(code: string, startLine: number, endLine: number, selectedDiagramId: string, diagramType?: string): D2Element | null {
    const lines = code.split('\n');

    // Try to parse header; if missing handle synthetic node for sequence diagrams
    const header = parseNodeHeader(lines, startLine, endLine);
    if (!header) {
        if (diagramType === 'sequence') {
            // create synthetic node for sequence diagrams
            const syntheticStyle: Record<string, string | number> = diagramType === 'sequence'
                ? {
                    fill: DEFAULT_D2_STYLES.sequenceFill,
                    stroke: DEFAULT_D2_STYLES.sequenceStroke,
                    'stroke-width': DEFAULT_D2_STYLES.sequenceStrokeWidth
                }
                : {
                    fill: DEFAULT_D2_STYLES.fill,
                    stroke: DEFAULT_D2_STYLES.stroke,
                    'stroke-width': DEFAULT_D2_STYLES.strokeWidth
                };

            return {
                type: 'node',
                id: selectedDiagramId,
                range: {
                    start: { line: startLine, column: 0 },
                    end: { line: endLine, column: lines[lines.length - 1].length }
                },
                data: {
                    id: selectedDiagramId,
                    label: selectedDiagramId,
                    labelExplicit: true,
                    shape: 'rectangle',
                    style: syntheticStyle,
                    range: {
                        start: { line: startLine, column: 0 },
                        end: { line: endLine, column: lines[lines.length - 1].length }
                    }
                }
            };
        }
        return null;
    }

    const { nodeId, node } = header;

    // Layer-specific extras
    const isLayer = isLayerNode(code);
    if (isLayer) handleLayerNodeExtras(node, code, startLine);

    // Parse node properties and apply
    const props = parseNodePropertiesFromLines(lines, startLine, isLayer);
    applyNodeProps(node, props);

    // Finalize defaults and label
    finalizeNode(node, nodeId, diagramType);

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

    // Use centralized complex edge regex
    const edgeMatch = firstLine.match(EDGE_MATCH_COMPLEX_REGEX);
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
    let blockLabel: string | undefined;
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
        if (insideBlock && trimmed.startsWith(LABEL_PREFIX)) {
            const labelValue = trimmed.slice(LABEL_PREFIX.length).trim();
            const unquoted = (labelValue.startsWith('"') && labelValue.endsWith('"'))
                || (labelValue.startsWith("'") && labelValue.endsWith("'"))
                ? labelValue.slice(1, -1)
                : labelValue;
            blockLabel = unquoted;
        }
        if (trimmed.startsWith(STYLE_PREFIX)) {
            const parsed = parseStyleFromLine(trimmed);
            if (parsed) {
                style[parsed.key] = parsed.value;
            }
        }
    }
    if (blockLabel !== undefined) {
        connection.label = blockLabel;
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

    const blockIdMatch = firstLine.match(BLOCK_ID_DECLARATION_REGEX);
    const blockId = blockIdMatch ? blockIdMatch[1] : selectedDiagramId;

    let markdownContent = '';
    let nearValue: string | undefined;
    const style: D2Style = {};

    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        const trimmed = raw.trim();

        // Parse markdown blocks using helper
        if (trimmed.includes(MD_TOKEN)) {
            const mdResult = parseMarkdownContent(lines, i);
            if (mdResult) {
                markdownContent += mdResult.content + '\n';
                i = mdResult.endIndex;
                continue;
            }
            // fallback to legacy behavior
            let j = i + 1;
            for (; j < lines.length; j++) {
                const t = lines[j].trim();
                if (t === MD_END) break;
                markdownContent += lines[j] + '\n';
            }
            i = j;
            continue;
        }

        // Parse near
        if (trimmed.startsWith(NEAR_PREFIX)) {
            nearValue = trimmed.replace(NEAR_PREFIX, '').trim();
            continue;
        }

        // Parse styles
        if (trimmed.startsWith(STYLE_PREFIX)) {
            const parsed = parseStyleFromLine(trimmed);
            if (parsed) style[parsed.key] = parsed.value;
            continue;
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
