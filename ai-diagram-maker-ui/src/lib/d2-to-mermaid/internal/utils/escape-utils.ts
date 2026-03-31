import { normalizeLabel, stripOuterQuotes } from './string-utils';

export function escapeTitleForComment(title: string): string {
    return title.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Escape for text inside Mermaid "...". Do not double `\`; `\n` from normalizeLabel must stay a single backslash for line breaks. */
export function escapeLabelForMermaid(label: string): string {
    return normalizeLabel(label).replace(/"/g, '\\"');
}

/** Flowchart edge labels: single line (matches common Mermaid style); node labels may still use `\\n`. */
export function escapeEdgeLabelForMermaid(label: string): string {
    return stripOuterQuotes(label)
        .replace(/\\n/g, ' ')
        .replace(/\r?\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/"/g, '\\"');
}

/** Flowchart container (subgraph) labels: single line for readability/layout stability. */
export function escapeContainerLabelForMermaid(label: string): string {
    return stripOuterQuotes(label)
        .replace(/\\n/g, ' ')
        .replace(/\r?\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/"/g, '\\"');
}
