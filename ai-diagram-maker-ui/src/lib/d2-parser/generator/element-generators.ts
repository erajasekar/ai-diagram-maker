import type { D2Field, D2Node, D2Connection, D2MarkdownBlock } from '../types';
import { formatD2StyleValue } from './formatting';
import { MD_BLOCK_REGEX, MD_BOLD_STAR, HEADING_REGEX } from '@/lib/d2-parser/parser/regex-constants';

/**
 * Generates D2 code for a field
 */
export function generateFieldCode(field: D2Field): string {
    let code = `${field.name}: ${field.type || ''}`;

    if (field.constraint) {
        code += ` {constraint: ${field.constraint}}`;
    }
    // Only emit style lines if the field originally had style in the source
    // or if the style object contains non-default user-provided entries.
    const hadStyleFlag = !!((field as unknown as Record<string, unknown>).__hadStyle);
    const effectiveStyle = field.style || {};
    const nonEmptyStyleEntries = Object.entries(effectiveStyle).filter(([, value]) => value !== undefined && value !== null && value !== '');

    if (hadStyleFlag && nonEmptyStyleEntries.length > 0) {
        const styleLines = nonEmptyStyleEntries.map(([key, value]) => `  style.${key}: ${formatD2StyleValue(value)}`).join('\n');
        code = `${field.name}: {\n${styleLines}\n}`;
    }

    return code;
}

/**
 * Generates D2 code for a layer diagram node with nested structure
 */
export function generateLayerNodeCode(node: D2Node): string {
    const lines: string[] = [];

    // Start with outer container
    if (node.label && node.label !== node.id) {
        lines.push(`${node.id}: ${node.label} {`);
    } else {
        lines.push(`${node.id}: {`);
    }

    // Add outer shape if exists
    if (node.shape && node.shape !== node.id) {
        lines.push(`  shape: ${node.shape}`);
    }

    // Add outer icon if exists
    if (node.icon) {
        lines.push(`  icon: "${node.icon}"`);
    }

    // Add outer styles
    if (node.style) {
        Object.entries(node.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '' && key !== 'id' && key !== node.id) {
                lines.push(`  style.${key}: ${formatD2StyleValue(value)}`);
            }
        });
    }

    // Add inner nested blocks
    if (Array.isArray(node.nestedChildren) && node.nestedChildren.length > 0) {
        // Special-case SQL table (ER diagrams): emit simple single-line field entries
        if (node.shape === 'sql_table') {
            lines.push(...generateSqlTableFields(node));
        } else {
            // Generate nested child blocks
            node.nestedChildren.forEach((child, idx) => {
                lines.push(...generateNestedChildBlock(child, node.id, idx));
            });
        }
    } else {
        // Backwards-compatible single inner block emission
        lines.push(...generateSingleInnerBlock(node));
    }

    lines.push('}');

    return lines.join('\n');
}

/**
 * Helper to extract title from markdown content
 */
function extractTitleFromMarkdown(markdown: string): string {
    const lines = markdown.split('\n');
    for (const line of lines) {
        const trimmed = line.trim();
        const boldMatch = trimmed.match(MD_BOLD_STAR);
        if (boldMatch) {
            return trimmed.replace(MD_BOLD_STAR, '$1');
        }
        const headingMatch = trimmed.match(HEADING_REGEX);
        if (headingMatch) {
            return headingMatch[1].trim();
        }
    }
    return 'Inner Element';
}

/**
 * Generates SQL table field lines for ER diagrams
 */
function generateSqlTableFields(node: D2Node): string[] {
    const lines: string[] = [];
    if (!node.nestedChildren) return lines;

    node.nestedChildren.forEach((child, idx) => {
        const fieldName = child.id || `${node.id}.child.${idx}`;
        const fieldType = (child as unknown as Record<string, unknown>).fieldType as string || '';
        const constraint = (child as unknown as Record<string, unknown>).constraint as string | undefined;
        let line = `  ${fieldName}: ${fieldType}`;
        if (constraint) {
            line += ` {constraint: ${constraint}}`;
        }
        lines.push(line);
    });

    return lines;
}

/**
 * Generates markdown content lines with proper indentation
 */
function generateMarkdownContentLines(mdContent: string, indentLevel: number = 2): string[] {
    const lines: string[] = [];
    const indent = '  '.repeat(indentLevel);

    lines.push(`${indent}label: |md`);
    const contentLines = mdContent.split('\n');
    contentLines.forEach(line => {
        lines.push(`${indent}  ${line}`);
    });
    lines.push(`${indent}|`);

    return lines;
}

/**
 * Generates a nested child block for layer diagrams
 */
function generateNestedChildBlock(child: D2Node, nodeId: string, idx: number): string[] {
    const lines: string[] = [];
    const childId = child.id || `${nodeId}.child.${idx}`;
    const childLabel = (child.label && child.label !== childId)
        ? child.label
        : (child.markdownContent ? extractTitleFromMarkdown(child.markdownContent) : childId);

    lines.push('');
    lines.push(`  ${childId}: ${childLabel} {`);

    // child shape
    if (child.shape) {
        lines.push(`    shape: ${child.shape}`);
    }

    // child icon
    if (child.icon) {
        lines.push(`    icon: "${child.icon}"`);
    }

    // child styles
    if (child.style) {
        Object.entries(child.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                lines.push(`    style.${key}: ${formatD2StyleValue(value)}`);
            }
        });
    }

    // child markdown content
    const mdContent = (child.markdownContent && child.markdownContent.trim()) || (() => {
        if (typeof child.label === 'string' && child.label.includes('|md')) {
            const m = (child.label as string).match(MD_BLOCK_REGEX);
            return m ? m[1].trim() : '';
        }
        return '';
    })();

    if (mdContent) {
        lines.push(...generateMarkdownContentLines(mdContent, 2));
    }

    lines.push('  }');

    return lines;
}

/**
 * Generates backwards-compatible single inner block
 */
function generateSingleInnerBlock(node: D2Node): string[] {
    const lines: string[] = [];
    const innerName = node.innerId || 'ui';
    const innerLabel = node.markdownContent ? extractTitleFromMarkdown(node.markdownContent) : 'Inner Element';

    lines.push('');
    lines.push(`  ${innerName}: ${innerLabel} {`);

    // Add inner shape
    if (node.innerShape) {
        lines.push(`    shape: ${node.innerShape}`);
    }

    // Add inner styles
    if (node.innerStyle) {
        Object.entries(node.innerStyle).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                lines.push(`    style.${key}: ${formatD2StyleValue(value)}`);
            }
        });
    }

    // Add markdown content if exists
    if (node.markdownContent && node.markdownContent.trim()) {
        lines.push(...generateMarkdownContentLines(node.markdownContent, 2));
    }

    lines.push('  }');

    return lines;
}

/**
 * Generates D2 code for a node
 */
export function generateNodeCode(node: D2Node): string {
    // Check if this is a layer node
    if (node.isLayerNode) {
        return generateLayerNodeCode(node);
    }

    const lines: string[] = [];

    // Check if we can use inline label syntax (label only, no other properties)
    const hasOnlyLabel = node.label &&
        !node.shape &&
        !node.icon &&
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

    // Add icon if exists
    if (node.icon) {
        lines.push(`  icon: "${node.icon}"`);
    }

    if (node.label && node.label !== node.id) {
        lines.push(`  label: "${node.label}"`);
    }

    // Add styles
    if (node.style) {
        Object.entries(node.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '' && key !== 'id' && key !== node.id) {
                lines.push(`  style.${key}: ${formatD2StyleValue(value)}`);
            }
        });
    }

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
            .filter(([, value]) => value !== undefined && value !== null && value !== '')
            .map(([key, value]) => `  style.${key}: ${formatD2StyleValue(value)}`);
        lines.push(`${connLine} {`);
        lines.push(...styleLines);
        lines.push('}');
    } else {
        lines.push(connLine);
    }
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
                lines.push(`  style.${key}: ${formatD2StyleValue(value)}`);
            }
        });
    }

    lines.push('}');

    return lines.join('\n');
}
