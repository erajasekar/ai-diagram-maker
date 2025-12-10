/**
 * Individual element code generators
 */

import type { D2Field, D2Node, D2Connection, D2MarkdownBlock } from '../types';
import { formatValue } from './formatting';

/**
 * Generates D2 code for a field
 */
export function generateFieldCode(field: D2Field): string {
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
export function generateNodeCode(node: D2Node): string {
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
export function generateEdgeCode(connection: D2Connection): string {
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
export function generateMarkdownCode(markdown: D2MarkdownBlock): string {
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
