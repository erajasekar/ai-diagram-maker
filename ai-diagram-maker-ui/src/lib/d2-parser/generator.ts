/**
 * D2 Code Generator - Updates D2 code with modified elements
 */

import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from './types';
import { findCompleteBlock } from '../code-highlighting';

/**
 * Generates updated D2 code for a modified element
 */
export function generateUpdatedD2Code(
    originalCode: string,
    element: D2Element,
    startLine: number,
    endLine: number
) {
    // Replace the old block (startLine to endLine) with the new block
    const lines = originalCode.split('\n');

    // By default replace the provided range. We'll attempt to narrow it to the
    // actual declaration for node/markdown elements found inside that range.
    let replaceStart = startLine;
    let replaceEnd = endLine;
    let declaredId: string | null = null;

    try {
        if (element.type === 'node' || element.type === 'markdown' || element.type === 'edge') {
            const elemId = element.id;
            const lastSegment = String(elemId).split('.').pop() || elemId;

            for (let i = startLine; i <= endLine && i < lines.length; i++) {
                const line = lines[i].trim();
                // For edges, match the edge declaration (source -> target)
                let declMatch;
                let isEdgeMatch = false;
                if (element.type === 'edge') {
                    // Match full edge pattern: source -> target
                    const edgePattern = /^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*"[^"]*")?\s*(\{|$)/;
                    declMatch = line.match(edgePattern);
                    if (declMatch) {
                        const source = declMatch[1];
                        const arrow = declMatch[2];
                        const target = declMatch[3];
                        // element.id is like "users.id -> posts.user_id"
                        // Normalize arrow types (convert --> to ->, <-- to ->)
                        const normalizedArrow = (arrow === '-->' || arrow === '<--') ? '->' : arrow;
                        const normalizedElemId = elemId.replace(/-->/g, '->').replace(/<--/g, '->');
                        // Check if this line matches the full edge pattern
                        const lineEdgeId = `${source} ${normalizedArrow} ${target}`;
                        isEdgeMatch = lineEdgeId === normalizedElemId ||
                            lineEdgeId === elemId ||
                            (source === elemId.split(' ')[0] && target === elemId.split(' ').pop());
                    }
                } else {
                    declMatch = line.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
                }
                if (!declMatch) continue;

                const candidateId = declMatch[1];
                // For edges, verify the full edge matches; for others, check id match
                if ((element.type === 'edge' && isEdgeMatch) ||
                    (element.type !== 'edge' && (candidateId === elemId || candidateId === lastSegment))) {
                    // For edges, don't set declaredId (we never rewrite edge patterns)
                    if (element.type !== 'edge') {
                        declaredId = candidateId;
                    }
                    const blockRange = findCompleteBlock(lines, i);
                    if (blockRange) {
                        replaceStart = blockRange.startLine;
                        replaceEnd = blockRange.endLine;
                    } else {
                        replaceStart = i;
                        replaceEnd = i;
                    }
                    break;
                }
            }
        }
    } catch (e) {
        // silent fallback to original range
    }

    // If the element id is a dotted path (e.g. 'presentation.ui') and we found
    // a parent block above, attempt to narrow the replacement to the inner
    // declared child block so we don't overwrite the entire parent container.
    try {
        if ((element.type === 'node' || element.type === 'markdown') && element.id.includes('.') && replaceEnd > replaceStart) {
            const lastSeg = String(element.id).split('.').pop() as string;
            for (let i = replaceStart + 1; i <= replaceEnd; i++) {
                const trimmed = lines[i].trim();
                if (trimmed.startsWith(`${lastSeg}:`) || trimmed === `${lastSeg}: {`) {
                    const innerRange = findCompleteBlock(lines, i);
                    if (innerRange) {
                        replaceStart = innerRange.startLine;
                        replaceEnd = innerRange.endLine;
                    } else {
                        replaceStart = i;
                        replaceEnd = i;
                    }
                    break;
                }
            }
        }
    } catch (e) {
        // ignore narrowing failures
    }

    // Generate new code now that we may know the declaredId/local id to use
    let newCode: string;
    // For edges we should merge existing style lines from the original block
    // with the modified element.style so that unspecified style keys are preserved.
    if (element.type === 'edge') {
        try {
            const existingLines = lines.slice(replaceStart, replaceEnd + 1);
            const existingStyle: Record<string, string | number> = {};
            let inBlock = false;
            for (const l of existingLines) {
                const t = l.trim();
                if (t.endsWith('{')) {
                    inBlock = true;
                    continue;
                }
                if (inBlock && t === '}') {
                    inBlock = false;
                    continue;
                }
                if (t.startsWith('style.')) {
                    const m = t.match(/^style\.([\w-]+):\s*(.+)/);
                    if (m) {
                        let key = m[1];
                        let val: string | number = m[2].trim().replace(/^['"]|['"]$/g, '');
                        if (!isNaN(Number(val))) val = Number(val);
                        existingStyle[key] = val;
                    }
                }
            }

            if ((element.data as D2Connection).style) {
                // Merge: user-updated keys override existing ones
                const merged: Record<string, string | number> = { ...existingStyle, ...((element.data as D2Connection).style as Record<string, any> || {}) };
                // Create a shallow copy of element with merged style for generation
                element = {
                    ...element,
                    data: {
                        ...(element.data as D2Connection),
                        style: merged as any
                    }
                } as D2Element;
            } else if (Object.keys(existingStyle).length > 0) {
                // If element has no style but original had styles, preserve them
                element = {
                    ...element,
                    data: {
                        ...(element.data as D2Connection),
                        style: existingStyle as any
                    }
                } as D2Element;
            }
        } catch (e) {
            // silent fallback - proceed without merging
        }
    }
    switch (element.type) {
        case 'field':
            newCode = generateFieldCode(element.data as D2Field);
            break;
        case 'node':
            // Only replace the block, do not duplicate node id
            newCode = generateNodeCode(element.data as D2Node);
            break;
        case 'edge':
            newCode = generateEdgeCode(element.data as D2Connection);
            break;
        case 'markdown':
            newCode = generateMarkdownCode(element.data as D2MarkdownBlock);
            break;
        default:
            return originalCode;
    }

    // If the source file declares the element with a local id (e.g. 'ui:' inside
    // a parent) but the element.id provided is dotted ('presentation.ui'),
    // adjust the generated block's leading id to match the declared short id.
    if (declaredId && declaredId !== element.id) {
        // Escape for regex
        const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const leadingPattern = new RegExp('^' + esc(String(element.id)) + '\\s*:');
        if (leadingPattern.test(newCode)) {
            newCode = newCode.replace(leadingPattern, `${declaredId}:`);
        }
    }

    const before = lines.slice(0, replaceStart);
    const after = lines.slice(replaceEnd + 1);
    return [...before, newCode, ...after].join('\n');
}

/**
 * Generates D2 code for a field
 */
function generateFieldCode(field: D2Field): string {
    let code = `${field.name}: ${field.type || ''}`;

    if (field.constraint) {
        code += ` {constraint: ${field.constraint}}`;
    }

    if (field.style && Object.keys(field.style).length > 0) {
        // Only include style lines with non-empty values
        const styleLines = Object.entries(field.style)
            .filter(([_, value]) => value !== undefined && value !== null && value !== '')
            .map(([key, value]) => `  style.${key}: ${formatValue(value)}`)
            .join('\n');
        if (styleLines.length > 0) {
            code = `${field.name}: {\n${styleLines}\n}`;
        }
    }

    return code;
}

/**
 * Generates D2 code for a node
 */
function generateNodeCode(node: D2Node): string {
    const lines: string[] = [];

    // Check if we can use inline label syntax (label only, no other properties)
    const hasOnlyLabel = node.label &&
        !node.shape &&
        (!node.style || Object.keys(node.style).length === 0) &&
        (!node.fields || node.fields.length === 0);

    if (hasOnlyLabel) {
        // Use inline syntax: Start: label {
        lines.push(`${node.id}: ${node.label} {`);
        lines.push('}');
        return lines.join('\n');
    }

    // Start with node declaration
    lines.push(`${node.id}: {`);

    // Add shape if exists
    if (node.shape && node.shape !== node.id) {
        lines.push(`  shape: ${node.shape}`);
    }

    // Add label only if it exists AND is different from the node ID
    // If label equals node ID, omit it (D2 will display the node ID by default)
    if (node.label && node.label !== node.id) {
        lines.push(`  label: "${node.label}"`);
    }

    // Add styles
    if (node.style) {
        Object.entries(node.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '' && key !== 'id' && key !== node.id) {
                lines.push(`  style.${key}: ${formatValue(value)}`);
            }
        });
    }

    // Add fields (for sql_table)
    if (node.fields && node.fields.length > 0) {
        node.fields.forEach(field => {
            if (field.name !== node.id) {
                let fieldLine = `  ${field.name}: ${field.type || ''}`;
                if (field.constraint) {
                    fieldLine += ` {constraint: ${field.constraint}}`;
                }
                lines.push(fieldLine);
            }
        });
    }

    lines.push('}');

    return lines.join('\n');
}

/**
 * Generates D2 code for an edge/connection
 */
function generateEdgeCode(connection: D2Connection): string {
    const lines: string[] = [];

    // Build connection line
    let connLine = `${connection.source} ${connection.connectionType} ${connection.target}`;
    if (connection.label) {
        connLine += `: "${connection.label}"`;
    }

    // For ERD edges, ensure only one style block inside the edge, and no style fields outside
    if (connection.style && Object.keys(connection.style).length > 0) {
        const styleLines = Object.entries(connection.style)
            .filter(([_, value]) => value !== undefined && value !== null && value !== '')
            .map(([key, value]) => `  style.${key}: ${formatValue(value)}`);
        lines.push(`${connLine} {`);
        lines.push(...styleLines);
        lines.push('}');
    } else {
        lines.push(connLine);
    }
    // Remove any duplicate style fields outside the block (handled by only generating inside)
    return lines.join('\n');
}

/**
 * Generates D2 code for a markdown block
 */
function generateMarkdownCode(markdown: D2MarkdownBlock): string {
    const lines: string[] = [];

    lines.push(`${markdown.id}: {`);
    lines.push('  label: |md');

    // Add markdown content with proper indentation
    const contentLines = markdown.content.split('\n');
    contentLines.forEach(line => {
        lines.push(`    ${line}`);
    });

    lines.push('  |');

    // Add near if exists
    if (markdown.near) {
        lines.push(`  near: ${markdown.near}`);
    }

    // Add styles
    if (markdown.style) {
        Object.entries(markdown.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                lines.push(`  style.${key}: ${formatValue(value)}`);
            }
        });
    }

    lines.push('}');

    return lines.join('\n');
}

/**
 * Formats a style value for D2 code
 */
function formatValue(value: string | number | boolean | undefined): string {
    if (value === undefined) {
        return '';
    }

    if (typeof value === 'string') {
        // Add quotes if value contains spaces or special characters
        if (value.includes(' ') || value.includes('#') || value.includes(',')) {
            return `"${value}"`;
        }
        return value;
    }

    return String(value);
}
