/**
 * D2 Code Generator - Updates D2 code with modified elements
 */

import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from './types';

/**
 * Generates updated D2 code for a modified element
 */
export function generateUpdatedD2Code(
    originalCode: string,
    element: D2Element,
    startLine: number,
    endLine: number
) {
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

    // Replace the old block (startLine to endLine) with the new block
    const lines = originalCode.split('\n');
    const before = lines.slice(0, startLine);
    const after = lines.slice(endLine + 1);
    // newCode is already a full block, so just insert it as-is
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

    // Start with node declaration
    lines.push(`${node.id}: {`);

    // Add shape if exists
    if (node.shape && node.shape !== node.id) {
        lines.push(`  shape: ${node.shape}`);
    }

    // Add label if exists
    if (node.label && node.label !== node.id) {
        lines.push(`  label: "${node.label}"`);
    }

    // Add near if exists
    if (node.near && node.near !== node.id) {
        lines.push(`  near: ${node.near}`);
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

/**
 * Deletes a D2 element from the code
 */
export function deleteD2Element(
    originalCode: string,
    startLine: number,
    endLine: number
): string {
    const lines = originalCode.split('\n');

    // Remove the element lines
    const before = lines.slice(0, startLine);
    const after = lines.slice(endLine + 1);

    // Clean up: remove empty lines if they result from deletion
    const result = [...before, ...after];

    // Remove duplicate empty lines
    const cleaned: string[] = [];
    let lastWasEmpty = false;

    for (const line of result) {
        const isEmpty = line.trim() === '';
        if (!isEmpty || !lastWasEmpty) {
            cleaned.push(line);
        }
        lastWasEmpty = isEmpty;
    }

    return cleaned.join('\n');
}
