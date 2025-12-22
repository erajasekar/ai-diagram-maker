import type { D2Element, D2Connection, D2Field, D2Node, D2MarkdownBlock, D2Style } from '../types';
import { findCompleteBlock } from '../../code-highlighting';
import {
    generateFieldCode,
    generateNodeCode,
    generateEdgeCode,
    generateMarkdownCode
} from './element-generators';
import { EDGE_DECLARATION_REGEX, NODE_DECLARATION_REGEX, STYLE_MATCH_REGEX } from '@/lib/d2-parser/parser/regex-constants';

/**
 * Finds the declaration line and block range for an element
 */
function findElementDeclaration(
    lines: string[],
    element: D2Element,
    startLine: number,
    endLine: number
): { replaceStart: number; replaceEnd: number; declaredId: string | null } {
    let replaceStart = startLine;
    let replaceEnd = endLine;
    let declaredId: string | null = null;

    if (!(element.type === 'node' || element.type === 'markdown' || element.type === 'edge')) {
        return { replaceStart, replaceEnd, declaredId };
    }

    const elemId = element.id;
    const lastSegment = String(elemId).split('.').pop() || elemId;

    for (let i = startLine; i <= endLine && i < lines.length; i++) {
        const line = lines[i].trim();
        let declMatch;
        let isEdgeMatch = false;

        if (element.type === 'edge') {
            declMatch = line.match(EDGE_DECLARATION_REGEX);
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
            declMatch = line.match(NODE_DECLARATION_REGEX);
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

    return { replaceStart, replaceEnd, declaredId };
}

/**
 * Narrows the replacement range for dotted/nested IDs
 */
function narrowDottedIdRange(
    lines: string[],
    element: D2Element,
    replaceStart: number,
    replaceEnd: number
): { replaceStart: number; replaceEnd: number } {
    if (!((element.type === 'node' || element.type === 'markdown') && element.id.includes('.') && replaceEnd > replaceStart)) {
        return { replaceStart, replaceEnd };
    }

    const segments = String(element.id).split('.');
    let searchStart = replaceStart;
    let foundInnerRange: { startLine: number; endLine: number } | null = null;

    for (let s = 0; s < segments.length; s++) {
        const seg = segments[s];
        let matched = false;

        for (let i = searchStart; i <= replaceEnd && i < lines.length; i++) {
            const trimmed = lines[i].trim();
            const segPattern = new RegExp('^' + seg.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&') + '\\s*:\\s*(?:[^\\{\\n]+)?\\s*(\\{|$)');

            if (segPattern.test(trimmed)) {
                const blockRange = findCompleteBlock(lines, i);
                if (blockRange) {
                    if (s === segments.length - 1) {
                        foundInnerRange = blockRange;
                    } else {
                        searchStart = blockRange.startLine + 1;
                        replaceEnd = blockRange.endLine;
                    }
                } else {
                    if (s === segments.length - 1) {
                        foundInnerRange = { startLine: i, endLine: i };
                    } else {
                        searchStart = i + 1;
                    }
                }
                matched = true;
                break;
            }
        }

        if (!matched) {
            foundInnerRange = null;
            break;
        }
    }

    if (foundInnerRange) {
        return { replaceStart: foundInnerRange.startLine, replaceEnd: foundInnerRange.endLine };
    }

    return { replaceStart, replaceEnd };
}

/**
 * Generates the new code based on element type
 */
function generateElementCode(element: D2Element): string | null {
    switch (element.type) {
        case 'field':
            return generateFieldCode(element.data as D2Field);
        case 'node':
            return generateNodeCode(element.data as D2Node);
        case 'edge':
            return generateEdgeCode(element.data as D2Connection);
        case 'markdown':
            return generateMarkdownCode(element.data as D2MarkdownBlock);
        default:
            return null;
    }
}

/**
 * Adjusts the generated code to use the declared ID if different from element ID
 */
function adjustCodeForDeclaredId(newCode: string, elementId: string, declaredId: string | null): string {
    if (declaredId && declaredId !== elementId) {
        const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const leadingPattern = new RegExp('^' + esc(String(elementId)) + '\\s*:');
        if (leadingPattern.test(newCode)) {
            return newCode.replace(leadingPattern, `${declaredId}:`);
        }
    }
    return newCode;
}

export function generateUpdatedD2Code(
    originalCode: string,
    element: D2Element,
    startLine: number,
    endLine: number
) {
    const lines = originalCode.split('\n');

    // Find declaration and initial range
    const decl = findElementDeclaration(lines, element, startLine, endLine);
    let replaceStart = decl.replaceStart;
    let replaceEnd = decl.replaceEnd;
    const declaredId = decl.declaredId;

    // Narrow range for dotted IDs
    try {
        ({ replaceStart, replaceEnd } = narrowDottedIdRange(lines, element, replaceStart, replaceEnd));
    } catch {
        // ignore narrowing failures
    }

    // Merge edge styles if needed
    let updatedElement = element;
    if (element.type === 'edge') {
        updatedElement = mergeEdgeStyles(lines, replaceStart, replaceEnd, element);
    }

    // Generate new code
    const newCode = generateElementCode(updatedElement);
    if (!newCode) {
        return originalCode;
    }

    // Adjust for declared ID
    let finalCode = adjustCodeForDeclaredId(newCode, element.id, declaredId);

    // Preserve untyped/enum-like lines from the original block when node fields were not present
    try {
        if (element.type === 'node') {
            const originalBlockLines = lines.slice(replaceStart, replaceEnd + 1);
            const innerLines = originalBlockLines.slice(1, originalBlockLines.length - 1);

            // Collect preserved candidates as full blocks when possible (to avoid
            // preserving only an opening line which would leave an unmatched '{').
            const preservedCandidates: string[] = [];
            for (let i = 0; i < innerLines.length; i++) {
                const raw = innerLines[i];
                const trimmed = raw.trim();
                if (trimmed.length === 0) continue;
                if (/^shape:\s*/.test(trimmed) || /^label:\s*/.test(trimmed) || /^near:\s*/.test(trimmed) || /^style\./.test(trimmed)) {
                    continue;
                }

                // If this line starts a nested block, capture the whole nested block
                if (trimmed.endsWith('{')) {
                    const blockLines = [raw];
                    let depth = 1;
                    let j = i + 1;
                    for (; j < innerLines.length; j++) {
                        const l = innerLines[j];
                        blockLines.push(l);
                        if (l.includes('{')) depth++;
                        if (l.includes('}')) {
                            depth--;
                            if (depth === 0) break;
                        }
                    }
                    preservedCandidates.push(blockLines.join('\n'));
                    i = j; // skip consumed lines
                } else {
                    preservedCandidates.push(trimmed);
                }
            }

            if (preservedCandidates.length > 0) {
                // Determine which candidates are missing from generated code. For
                // multi-line blocks, check by declaration line to avoid whitespace
                // mismatches; for single-line candidates, check inclusion directly.
                const missing: string[] = [];
                for (const cand of preservedCandidates) {
                    const firstLine = cand.split('\n')[0].trim();
                    if (!finalCode.includes(firstLine)) {
                        missing.push(cand);
                    }
                }

                if (missing.length > 0) {
                    const insertPos = finalCode.lastIndexOf('}');
                    if (insertPos !== -1) {
                        // Use the original indentation from preserved blocks when available
                        const injection = missing.map(m => m).join('\n\n');
                        const prefix = finalCode[insertPos - 1] === '\n' ? '' : '\n';
                        const newFinal = finalCode.slice(0, insertPos) + prefix + injection + '\n' + finalCode.slice(insertPos);
                        // eslint-disable-next-line no-console
                        console.log('[code-generator] Injecting preserved lines into finalCode', { missing, newFinalSnippet: newFinal.slice(0, 800) });
                        finalCode = newFinal;
                    }
                }
            }
        }
    } catch {
        // ignore preservation errors
    }

    // Reconstruct the full code
    const before = lines.slice(0, replaceStart);
    const after = lines.slice(replaceEnd + 1);
    return [...before, finalCode, ...after].join('\n');
}

/**
 * Merges existing edge styles with modified styles
 */
function mergeEdgeStyles(
    lines: string[],
    replaceStart: number,
    replaceEnd: number,
    element: D2Element
): D2Element {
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
                const m = t.match(STYLE_MATCH_REGEX);
                if (m) {
                    const key = m[1];
                    let val: string | number = m[2].trim().replace(/^['"]|['"]$/g, '');
                    if (!isNaN(Number(val))) val = Number(val);
                    existingStyle[key] = val;
                }
            }
        }

        const conn = element.data as D2Connection;
        if (conn.style) {
            const merged: D2Style = {
                ...existingStyle,
                ...(conn.style as D2Style)
            };
            element = {
                ...element,
                data: {
                    ...conn,
                    style: merged
                }
            } as D2Element;
        } else if (Object.keys(existingStyle).length > 0) {
            element = {
                ...element,
                data: {
                    ...conn,
                    style: existingStyle as D2Style
                }
            } as D2Element;
        }
    } catch {
        // silent fallback - proceed without merging
    }

    return element;
}
