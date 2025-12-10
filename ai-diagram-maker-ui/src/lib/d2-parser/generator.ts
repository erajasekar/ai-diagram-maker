import type { D2Element, D2Field, D2Node, D2Connection, D2MarkdownBlock, D2Style } from './types';
import { findCompleteBlock } from '../code-highlighting';


export function generateUpdatedD2Code(
    originalCode: string,
    element: D2Element,
    startLine: number,
    endLine: number
) {
    const lines = originalCode.split('\n');
    let replaceStart = startLine;
    let replaceEnd = endLine;
    let declaredId: string | null = null;

    try {
        if (element.type === 'node' || element.type === 'markdown' || element.type === 'edge') {
            const elemId = element.id;
            const lastSegment = String(elemId).split('.').pop() || elemId;

            for (let i = startLine; i <= endLine && i < lines.length; i++) {
                const line = lines[i].trim();
                let declMatch;
                let isEdgeMatch = false;
                if (element.type === 'edge') {
                    const edgePattern = /^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*"[^"]*")?\s*(\{|$)/;
                    declMatch = line.match(edgePattern);
                    if (declMatch) {
                        const source = declMatch[1];
                        const arrow = declMatch[2];
                        const target = declMatch[3];
                        const normalizedArrow = (arrow === '-->' || arrow === '<--') ? '->' : arrow;
                        const normalizedElemId = elemId.replace(/-->/g, '->').replace(/<--/g, '->');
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
                if ((element.type === 'edge' && isEdgeMatch) ||
                    (element.type !== 'edge' && (candidateId === elemId || candidateId === lastSegment))) {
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
    }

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
    }

    let newCode: string;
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
                const merged: Record<string, string | number> = { ...existingStyle, ...((element.data as D2Connection).style as Record<string, any> || {}) };
                element = {
                    ...element,
                    data: {
                        ...(element.data as D2Connection),
                        style: merged as any
                    }
                } as D2Element;
            } else if (Object.keys(existingStyle).length > 0) {
                element = {
                    ...element,
                    data: {
                        ...(element.data as D2Connection),
                        style: existingStyle as any
                    }
                } as D2Element;
            }
        } catch (e) {
        }
    }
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

    if (declaredId && declaredId !== element.id) {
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


function generateFieldCode(field: D2Field): string {
    let code = `${field.name}: ${field.type || ''}`;

    if (field.constraint) {
        code += ` {constraint: ${field.constraint}}`;
    }

    if (field.style && Object.keys(field.style).length > 0) {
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

function generateNodeCode(node: D2Node): string {
    const lines: string[] = [];

    const hasOnlyLabel = node.label &&
        !node.shape &&
        (!node.style || Object.keys(node.style).length === 0) &&
        (!node.fields || node.fields.length === 0);

    if (hasOnlyLabel) {
        lines.push(`${node.id}: ${node.label} {`);
        lines.push('}');
        return lines.join('\n');
    }

    lines.push(`${node.id}: {`);

    if (node.shape && node.shape !== node.id) {
        lines.push(`  shape: ${node.shape}`);
    }

    if (node.label && node.label !== node.id) {
        lines.push(`  label: "${node.label}"`);
    }

    if (node.style) {
        Object.entries(node.style).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '' && key !== 'id' && key !== node.id) {
                lines.push(`  style.${key}: ${formatValue(value)}`);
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

function generateEdgeCode(connection: D2Connection): string {
    const lines: string[] = [];

    let connLine = `${connection.source} ${connection.connectionType} ${connection.target}`;
    if (connection.label) {
        connLine += `: "${connection.label}"`;
    }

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
    return lines.join('\n');
}

function generateMarkdownCode(markdown: D2MarkdownBlock): string {
    const lines: string[] = [];

    lines.push(`${markdown.id}: {`);
    lines.push('  label: |md');

    const contentLines = markdown.content.split('\n');
    contentLines.forEach(line => {
        lines.push(`    ${line}`);
    });

    lines.push('  |');

    if (markdown.near) {
        lines.push(`  near: ${markdown.near}`);
    }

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


function formatValue(value: string | number | boolean | undefined): string {
    if (value === undefined) {
        return '';
    }

    if (typeof value === 'string') {
        if (value.includes(' ') || value.includes('#') || value.includes(',')) {
            return `"${value}"`;
        }
        return value;
    }

    return String(value);
}
