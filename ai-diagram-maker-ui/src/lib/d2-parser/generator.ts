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
        if (element.type === 'node' || element.type === 'markdown') {
            const elemId = element.id;
            const lastSegment = String(elemId).split('.').pop() || elemId;

            for (let i = startLine; i <= endLine && i < lines.length; i++) {
                const line = lines[i].trim();
                const declMatch = line.match(/^([\w.\-]+):\s*(.+?)\s*(\{|$)/);
                if (!declMatch) continue;

                const candidateId = declMatch[1];
                // If the file declares the full id or the short id (last segment), use it
                if (candidateId === elemId || candidateId === lastSegment) {
                    declaredId = candidateId;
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

    // Generate new code now that we may know the declaredId/local id to use
    let newCode: string;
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

    // If there are styles, add them in a block
    if (connection.style && Object.keys(connection.style).length > 0) {
        const styleLines = Object.entries(connection.style)
            .filter(([_, value]) => value !== undefined && value !== null && value !== '')
            .map(([key, value]) => `  style.${key}: ${formatValue(value)}`);
        if (styleLines.length > 0) {
            lines.push(`${connLine} {`);
            lines.push(...styleLines);
            lines.push('}');
        } else {
            lines.push(connLine);
        }
    } else {
        lines.push(connLine);
    }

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
