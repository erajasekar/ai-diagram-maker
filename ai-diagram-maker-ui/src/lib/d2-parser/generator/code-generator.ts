/**
 * Main code generator for D2 elements
 */

import type { D2Element, D2Connection } from '../types';
import { findCompleteBlock } from '../../code-highlighting';
import {
    generateFieldCode,
    generateNodeCode,
    generateEdgeCode,
    generateMarkdownCode
} from './element-generators';

/**
 * Generates updated D2 code for a modified element
 */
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
        // silent fallback to original range
    }

    // If the element id is a dotted path (e.g. 'presentation.ui') and we found
    // a parent block above, attempt to narrow the replacement to the inner
    // declared child block so we don't overwrite the entire parent container.
    try {
        // If the element id is a dotted path (e.g. 'presentation.ui'), attempt
        // to traverse the nested segments and locate the exact inner block to
        // replace. This is more robust than only searching for the last segment
        // because parent blocks may have labels and different formatting.
        if ((element.type === 'node' || element.type === 'markdown') && element.id.includes('.') && replaceEnd > replaceStart) {
            const segments = String(element.id).split('.');

            // Start search within the current parent range to avoid global false positives
            let searchStart = replaceStart;
            let foundInnerRange: { startLine: number; endLine: number } | null = null;

            for (let s = 0; s < segments.length; s++) {
                const seg = segments[s];
                let matched = false;

                for (let i = searchStart; i <= replaceEnd && i < lines.length; i++) {
                    const trimmed = lines[i].trim();

                    // Match patterns like `id:` or `id: Label {` or `id: {`
                    const segPattern = new RegExp('^' + seg.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&') + '\\s*:\\s*(?:[^\\{\\n]+)?\\s*(\\{|$)');
                    if (segPattern.test(trimmed)) {
                        const blockRange = findCompleteBlock(lines, i);
                        if (blockRange) {
                            // If this is the final segment, use its block as the replacement
                            if (s === segments.length - 1) {
                                foundInnerRange = blockRange;
                            } else {
                                // Narrow the next search to the interior of this block
                                searchStart = blockRange.startLine + 1;
                                replaceEnd = blockRange.endLine;
                            }
                        } else {
                            // treat the single line as the block for non-braced declarations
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
                    // If any segment is not found within the parent range, abort narrowing
                    foundInnerRange = null;
                    break;
                }
            }

            if (foundInnerRange) {
                replaceStart = foundInnerRange.startLine;
                replaceEnd = foundInnerRange.endLine;
            }
        }
    } catch (e) {
        // ignore narrowing failures
    }

    let newCode: string;

    // For edges we should merge existing style lines from the original block
    // with the modified element.style so that unspecified style keys are preserved.
    if (element.type === 'edge') {
        element = mergeEdgeStyles(lines, replaceStart, replaceEnd, element);
    }

    switch (element.type) {
        case 'field':
            newCode = generateFieldCode(element.data as any);
            break;
        case 'node':
            newCode = generateNodeCode(element.data as any);
            break;
        case 'edge':
            newCode = generateEdgeCode(element.data as D2Connection);
            break;
        case 'markdown':
            newCode = generateMarkdownCode(element.data as any);
            break;
        default:
            return originalCode;
    }

    // If the source file declares the element with a local id (e.g. 'ui:' inside
    // a parent) but the element.id provided is dotted ('presentation.ui'),
    // adjust the generated block's leading id to match the declared short id.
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
            const merged: Record<string, string | number> = {
                ...existingStyle,
                ...((element.data as D2Connection).style as Record<string, any> || {})
            };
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

    return element;
}
