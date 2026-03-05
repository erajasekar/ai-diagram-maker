import type { D2Element, D2Connection } from '@/lib/d2-parser/types';
import type { BlockInfo } from '../hooks/useD2ElementParser';
import { findCompleteBlock } from '@/lib/code-highlighting';
import { ARROW_PATTERN_REGEX, normalizeArrowPattern } from '@/lib/d2-parser/parser/arrow-detection-utils';
import { QUOTE_CHAR_REGEX, NEWLINE_SPLIT_REGEX, ARROW_SPLIT_REGEX, QUOTED_TEXT_REGEX, OCCURRENCE_MARKER_REGEX, PARENTHESES_QUOTES_REGEX, EDGE_PATTERN_REGEX, SEQUENCE_LINE_EDGE_REGEX, LEADING_TRAILING_QUOTES_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import type { D2ConnectionType } from '@/lib/d2-parser/constants';
import { DEFAULT_D2_STYLES } from '@/lib/d2-parser/constants';

// Regex constants are imported from shared regex-constants

interface ExtractedBlock {
    code: string;
    startLine: number;
    endLine: number;
}

interface SyntheticResult {
    element: D2Element;
    blockInfo: BlockInfo;
}

/**
 * Checks if a line contains an edge/arrow pattern
 * @param line - The line to check
 * @returns true if the line contains an arrow pattern
 */
function isEdgeLine(line: string): boolean {
    return ARROW_PATTERN_REGEX.test(line);
}

export function findSyntheticElement(
    d2Code: string,
    selectedDiagramId: string,
    diagramType?: string
): SyntheticResult | null {
    try {
        const raw = String(selectedDiagramId || '');
        const parts = raw.split('::').filter(Boolean);
        const candidate = parts.length ? parts[parts.length - 1].replace(QUOTE_CHAR_REGEX, '').trim() : '';

        if (!candidate) return null;

        const lines = d2Code.split(NEWLINE_SPLIT_REGEX);
        const labelMatch = raw.match(QUOTED_TEXT_REGEX);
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
            const line = lines[foundLine].trim();

            // Only return a synthetic edge when the raw selection explicitly
            // indicates an edge (e.g., contains an arrow token). This prevents
            // actor/shape clicks (which often only appear on edge lines) from
            // incorrectly opening the Edge editor instead of the Node editor.
            const rawSelection = String(selectedDiagramId || '');
            const baseId = rawSelection.split('::')[0].replace(OCCURRENCE_MARKER_REGEX, '').trim();
            const rawIndicatesEdge = ARROW_PATTERN_REGEX.test(baseId) || ARROW_PATTERN_REGEX.test(baseId.replace(/^\(|\)$/g, ''));

            const edgeMatch = line.match(EDGE_PATTERN_REGEX);
            if (edgeMatch && rawIndicatesEdge) {
                const source = edgeMatch[1];
                let connector = edgeMatch[2];
                const target = edgeMatch[3];
                const label = edgeMatch[4];

                // Normalize arrow patterns
                connector = normalizeArrowPattern(connector);

                const connection: D2Connection = {
                    source,
                    target,
                    connectionType: connector as D2ConnectionType,
                    range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: line.length } }
                };
                if (label) connection.label = label;

                const syntheticEdge: D2Element = {
                    type: 'edge',
                    id: `${source} ${connector} ${target}`,
                    range: connection.range,
                    data: connection
                };

                // Prefer inserting synthetic declarations after top-level diagram metadata
                // (title block or shape declaration) instead of directly before the matched edge.
                const insertAt = computePreferredInsertLine(lines);
                return {
                    element: syntheticEdge,
                    blockInfo: { startLine: foundLine, endLine: foundLine, synthetic: true, insertAtLine: insertAt }
                };
            }

            // Fallback for sequence-style lines with quoted source/target (e.g. User -> "Login API": "Calls Login API")
            if (rawIndicatesEdge) {
                const seqMatch = line.match(SEQUENCE_LINE_EDGE_REGEX);
                if (seqMatch) {
                    const connectorMatch = line.match(/(-->|->|<--|<-|<->|--)/);
                    const connector = connectorMatch ? normalizeArrowPattern(connectorMatch[1]) : '->';
                    const source = seqMatch[1].trim().replace(LEADING_TRAILING_QUOTES_REGEX, '').trim();
                    const target = seqMatch[2].trim().replace(LEADING_TRAILING_QUOTES_REGEX, '').trim();
                    const labelMatch = line.match(/:\s*"([^"]*)"|:\s*'([^']*)'/);
                    const label = labelMatch ? (labelMatch[1] ?? labelMatch[2] ?? '').trim() : '';

                    const connection: D2Connection = {
                        source,
                        target,
                        connectionType: connector as D2ConnectionType,
                        range: { start: { line: foundLine, column: 0 }, end: { line: foundLine, column: line.length } }
                    };
                    if (label) connection.label = label;

                    const syntheticEdge: D2Element = {
                        type: 'edge',
                        id: `${source} ${connector} ${target}`,
                        range: connection.range,
                        data: connection
                    };

                    const insertAt = computePreferredInsertLine(lines);
                    return {
                        element: syntheticEdge,
                        blockInfo: { startLine: foundLine, endLine: foundLine, synthetic: true, insertAtLine: insertAt }
                    };
                }
            }

            // Fallback: return a synthetic node when an exact edge wasn't parsed
            // or when the raw selection did not specifically indicate an edge.
            let defaultStyle: Record<string, string | number> = {};
            if (diagramType === 'sequence') {
                defaultStyle = { fill: DEFAULT_D2_STYLES.sequenceFill, stroke: DEFAULT_D2_STYLES.sequenceStroke, 'stroke-width': DEFAULT_D2_STYLES.sequenceStrokeWidth };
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

            const insertAt = computePreferredInsertLine(lines);
            return {
                element: syntheticElement,
                blockInfo: { startLine: -1, endLine: -1, synthetic: true, insertAtLine: insertAt }
            };
        }
    } catch {
        // Silently fail
    }

    return null;
}

/**
 * Determine a preferred insertion line for synthetic declarations.
 * Prefer placing after the `title` block if present, then after a `shape:` line,
 * otherwise fall back to top of file (0).
 */
function computePreferredInsertLine(lines: string[]): number {
    try {
        for (let i = 0; i < lines.length; i++) {
            const t = lines[i].trim();
            if (t.startsWith('title:')) {
                const block = findCompleteBlock(lines, i);
                const insertLine = Math.min(lines.length, block.endLine + 1);
                console.log('🎯 computePreferredInsertLine: found title at', i, 'block ends at', block.endLine, 'returning insertLine:', insertLine);
                return insertLine;
            }
        }

        for (let i = 0; i < lines.length; i++) {
            const t = lines[i].trim();
            if (t.startsWith('shape:')) {
                const insertLine = Math.min(lines.length, i + 1);
                console.log('🎯 computePreferredInsertLine: found shape at', i, 'returning insertLine:', insertLine);
                return insertLine;
            }
        }

        return 0;
    } catch {
        return 0;
    }
}

/**
 * Extracts the label text from a quoted string
 * @param text - The text potentially containing a quoted label
 * @returns The extracted label or empty string
 */
function extractQuotedLabel(text: string): string {
    const quotedMatch = text.match(QUOTED_TEXT_REGEX);
    return quotedMatch ? quotedMatch[1].trim() : '';
}

/**
 * Extracts the label from the part after '::' separator
 * @param text - The raw selection text
 * @returns The extracted label or empty string
 */
function extractLabelAfterSeparator(text: string): string {
    const afterParts = text.split('::');
    if (afterParts.length > 1) {
        let label = afterParts.slice(1).join('::').trim();
        // Remove occurrence markers like [0]
        label = label.replace(OCCURRENCE_MARKER_REGEX, '').trim();
        // Remove surrounding parentheses and quotes
        label = label.replace(PARENTHESES_QUOTES_REGEX, '').trim();
        return label;
    }
    return '';
}

/**
 * Checks if a line contains the given label (either raw or quoted)
 * @param line - The line to check
 * @param label - The label to find
 * @returns true if the line contains the label
 */
function lineContainsLabel(line: string, label: string): boolean {
    const hasRawLabel = line.includes(label);
    const hasQuotedLabel = line.includes(`"${label}"`) || line.includes(`'${label}'`);
    return hasRawLabel || hasQuotedLabel;
}

export function findClickedLabelExtract(
    d2Code: string,
    rawSelection: string,
    extracted: ExtractedBlock
): ExtractedBlock | null {
    // Try to extract the clicked label from quoted text first
    let clickedLabel = extractQuotedLabel(rawSelection);

    // If not found in quotes, try extracting from after '::' separator
    if (!clickedLabel) {
        clickedLabel = extractLabelAfterSeparator(rawSelection);
    }

    // If no label found or it's already in the extracted code, return null
    if (!clickedLabel || extracted.code.includes(clickedLabel)) {
        return null;
    }

    // Search for the label in edge lines - use findCompleteBlock so we get the full block
    // (including block label:) which overrides inline label
    const allLines = d2Code.split(NEWLINE_SPLIT_REGEX);
    for (let i = 0; i < allLines.length; i++) {
        const line = allLines[i];
        if (!isEdgeLine(line)) continue;

        if (lineContainsLabel(line, clickedLabel)) {
            const { startLine, endLine } = findCompleteBlock(allLines, i);
            const code = allLines.slice(startLine, endLine + 1).join('\n');
            return { code, startLine, endLine };
        }
    }

    return null;
}

export function findOccurrenceExtract(
    d2Code: string,
    rawSelection: string
): ExtractedBlock | null {
    const occMatch = rawSelection.match(OCCURRENCE_MARKER_REGEX);
    if (!occMatch) return null;

    const occIndex = parseInt(occMatch[1], 10);
    if (isNaN(occIndex) || occIndex <= 0) return null;

    const simple = rawSelection.replace(OCCURRENCE_MARKER_REGEX, '').replace(PARENTHESES_QUOTES_REGEX, '').split('::')[0].trim();
    const parts = simple.split(ARROW_SPLIT_REGEX).map(s => s.trim()).filter(Boolean);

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
        const { startLine, endLine } = findCompleteBlock(allLines, chosen);
        const code = allLines.slice(startLine, endLine + 1).join('\n');
        return { code, startLine, endLine };
    }

    return null;
}
