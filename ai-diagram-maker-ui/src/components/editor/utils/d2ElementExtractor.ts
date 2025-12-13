import type { D2Element } from '@/lib/d2-parser/types';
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
            let defaultStyle: Record<string, any> = {};
            if (diagramType === 'sequence') {
                // Always use white fill, black stroke, and stroke width 1 for synthetic sequence nodes
                defaultStyle = {
                    fill: '#FFFFFF',
                    stroke: '#000000',
                    'stroke-width': 1
                };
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
