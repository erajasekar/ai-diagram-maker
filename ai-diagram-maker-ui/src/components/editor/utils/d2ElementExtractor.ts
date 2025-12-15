import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import type { BlockInfo } from '../hooks/useD2ElementParser';

interface ExtractedBlock {
    code: string;
    startLine: number;
    endLine: number;
}

interface SyntheticResult {
    element: D2Element;
    blockInfo: BlockInfo;
}

export function findSyntheticElement(
    d2Code: string,
    selectedDiagramId: string,
    diagramType?: string
): SyntheticResult | null {
    try {
        const raw = String(selectedDiagramId || '');
        const parts = raw.split('::').filter(Boolean);
        const candidate = parts.length ? parts[parts.length - 1].replace(/"/g, '').trim() : '';

        if (!candidate) return null;

        const lines = d2Code.split(/\r?\n/);
        const labelMatch = raw.match(/"([^"]+)"/);
        const labelCandidate = labelMatch ? labelMatch[1].trim() : '';

        let foundLine = -1;

        if (labelCandidate) {
            for (let i = 0; i < lines.length; i++) {
                const ln = lines[i];
                if (isEdgeLine(ln) && ln.includes(candidate) && ln.includes(labelCandidate)) {
                    foundLine = i;
                    break;
                }
            }
        }

        if (foundLine === -1) {
            for (let i = 0; i < lines.length; i++) {
                const ln = lines[i];
                if (isEdgeLine(ln) && ln.includes(candidate)) {
                    foundLine = i;
                    break;
                }
            }
        }

        if (foundLine >= 0) {
            // For sequence diagrams, extract diagram-level style defaults if present
            const ln = lines[foundLine].trim();

            // Only return a synthetic edge when the raw selection explicitly
            // indicates an edge (e.g., contains an arrow token). This prevents
            // actor/shape clicks (which often only appear on edge lines) from
            // incorrectly opening the Edge editor instead of the Node editor.
            const raw = String(selectedDiagramId || '');
            const rawIndicatesEdge = /-->|->|<--|<-|<->|--/.test(raw);

            const edgeMatch = ln.match(/^([\w.()\-]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.()\-]+)(?::\s*"([^"]*)")?/);
            if (edgeMatch && rawIndicatesEdge) {
                const src = edgeMatch[1];
                let conn = edgeMatch[2];
                const tgt = edgeMatch[3];
                const lbl = edgeMatch[4];
                if (conn === '-->' || conn === '<--') conn = '->';

                const connection: D2Connection = {
                    source: src,
                    target: tgt,
                    connectionType: conn as import('@/lib/d2-parser/constants').D2ConnectionType,
                    range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: ln.length } }
                };
                if (lbl) connection.label = lbl;

                const syntheticEdge: D2Element = {
                    type: 'edge',
                    id: `${src} ${conn} ${tgt}`,
                    range: connection.range,
                    data: connection
                };

                return {
                    element: syntheticEdge,
                    blockInfo: { startLine: foundLine, endLine: foundLine, synthetic: true, insertAtLine: foundLine }
                };
            }

            // Fallback: return a synthetic node when an exact edge wasn't parsed
            // or when the raw selection did not specifically indicate an edge.
            let defaultStyle: Record<string, string | number> = {};
            if (diagramType === 'sequence') {
                defaultStyle = { fill: '#FFFFFF', stroke: '#000000', 'stroke-width': 1 };
            }

            const syntheticElement: D2Element = {
                type: 'node',
                id: candidate,
                range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: 0 } },
                data: {
                    id: candidate,
                    label: candidate,
                    labelExplicit: true,
                    range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: 0 } },
                    ...(diagramType === 'sequence' ? { shape: 'rectangle', style: defaultStyle } : {})
                }
            };

            return {
                element: syntheticElement,
                blockInfo: { startLine: -1, endLine: -1, synthetic: true, insertAtLine: foundLine }
            };
        }
    } catch {
        // Silently fail
    }

    return null;
}

export function findClickedLabelExtract(
    d2Code: string,
    rawSelection: string,
    extracted: ExtractedBlock
): ExtractedBlock | null {
    let clickedLabel = '';
    const quotedMatch = rawSelection.match(/"([^"]+)"/);

    if (quotedMatch) {
        clickedLabel = quotedMatch[1].trim();
    } else {
        const afterParts = rawSelection.split('::');
        if (afterParts.length > 1) {
            clickedLabel = afterParts.slice(1).join('::').trim().replace(/\[\d+\]\s*$/, '').trim();
            clickedLabel = clickedLabel.replace(/^\(|\)$/g, '').replace(/^['"]|['"]$/g, '').trim();
        }
    }

    if (!clickedLabel || extracted.code.includes(clickedLabel)) {
        return null;
    }

    const allLines = d2Code.split(/\r?\n/);
    for (let i = 0; i < allLines.length; i++) {
        const ln = allLines[i];
        if (!isEdgeLine(ln)) continue;

        const hasRaw = ln.includes(clickedLabel);
        const hasQuoted = ln.includes(`"${clickedLabel}"`) || ln.includes(`'${clickedLabel}'`);

        if (hasRaw || hasQuoted) {
            return { code: ln.trim(), startLine: i, endLine: i };
        }
    }

    return null;
}

export function findOccurrenceExtract(
    d2Code: string,
    rawSelection: string
): ExtractedBlock | null {
    const occMatch = rawSelection.match(/\[(\d+)\]\s*$/);
    if (!occMatch) return null;

    const occIndex = parseInt(occMatch[1], 10);
    if (isNaN(occIndex) || occIndex <= 0) return null;

    const simple = rawSelection.replace(/\[\d+\]/g, '').replace(/^\(|\)$/g, '').split('::')[0].trim();
    const parts = simple.split(/->|<-|<->|-->|--/).map(s => s.trim()).filter(Boolean);

    if (parts.length !== 2) return null;

    const allLines = d2Code.split(/\r?\n/);
    const matches: number[] = [];

    for (let i = 0; i < allLines.length; i++) {
        const ln = allLines[i];
        if (isEdgeLine(ln) && ln.includes(parts[0]) && ln.includes(parts[1])) {
            matches.push(i);
        }
    }

    if (matches.length >= occIndex) {
        const chosen = matches[occIndex - 1];
        return { code: allLines[chosen].trim(), startLine: chosen, endLine: chosen };
    }

    return null;
}

function isEdgeLine(line: string): boolean {
    return line.includes('->') || line.includes('-->') || line.includes('<-') || line.includes('<--');
}
