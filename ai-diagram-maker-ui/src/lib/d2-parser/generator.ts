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
): string {
    const lines = originalCode.split('\n');

    let newCode: string;
    switch (element.type) {
        case 'field':
            newCode = generateFieldCode(element.data as D2Field);
            break;
        case 'node':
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

    // Get the indentation from the original first line
    const originalFirstLine = lines[startLine];
    const indentMatch = originalFirstLine.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1] : '';

    // Apply indentation to new code
    const indentedNewCode = newCode.split('\n')
        .map((line, idx) => {
            if (idx === 0) {
                return indent + line;
            }
            // For subsequent lines, preserve their relative indentation
            return line ? indent + line : line;
        })
        .join('\n');

    // Replace the old code with new code
    const before = lines.slice(0, startLine);
    const after = lines.slice(endLine + 1);

    return [...before, indentedNewCode, ...after].join('\n');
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
        // If style exists, we need to expand to block format
        const styleLines = Object.entries(field.style)
            .map(([key, value]) => `  style.${key}: ${formatValue(value)}`)
            .join('\n');
        code = `${field.name}: {\n${styleLines}\n}`;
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
    if (node.shape) {
        lines.push(`  shape: ${node.shape}`);
    }

    // Add label if exists
    if (node.label) {
        lines.push(`  label: "${node.label}"`);
    }

    // Add near if exists
    if (node.near) {
        lines.push(`  near: ${node.near}`);
    }

    // Add styles
    if (node.style) {
        Object.entries(node.style).forEach(([key, value]) => {
            lines.push(`  style.${key}: ${formatValue(value)}`);
        });
    }

    // Add fields (for sql_table)
    if (node.fields && node.fields.length > 0) {
        node.fields.forEach(field => {
            let fieldLine = `  ${field.name}: ${field.type || ''}`;
            if (field.constraint) {
                fieldLine += ` {constraint: ${field.constraint}}`;
            }
            lines.push(fieldLine);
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
        lines.push(`${connLine} {`);
        Object.entries(connection.style).forEach(([key, value]) => {
            lines.push(`  style.${key}: ${formatValue(value)}`);
        });
        lines.push('}');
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
            lines.push(`  style.${key}: ${formatValue(value)}`);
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
