import { normalizeLabel, stripOuterQuotes } from './string-utils';

function beautifySingleNewlineLabel(normalized: string): string {
    // `normalized` uses Mermaid line breaks like `\n`.
    // Only tweak labels that have exactly one `\n` (avoid breaking bullet lists).
    const parts = normalized.split('\\n');
    if (parts.length !== 2) return normalized;

    const [a, b] = parts;
    const left = a.trim();
    const right = b.trim();
    if (!left || !right) return normalized;

    // Convert `Foo\n(bar)` -> `Foo (bar)`
    const paren = right.match(/^\(([^)]*)\)$/);
    if (paren) return `${left} (${paren[1]})`;

    // Convert `Tree-Sitter\nParser` -> `Tree-Sitter Parser` (short, simple second line)
    if (right.length <= 24 && !right.startsWith('-') && !/[{}[\]:]/.test(right)) {
        return `${left} ${right}`;
    }

    return normalized;
}

function beautifyInlineJsonish(normalized: string): string {
    // Only touch short, single-line object-like snippets.
    if (normalized.includes('\\n')) return normalized;
    const t = normalized.trim();
    if (!t.startsWith('{') || !t.endsWith('}')) return normalized;
    if (t.length > 220) return normalized;

    // Convert JSON-ish quoted keys into JS-object-ish keys.
    // Note: many D2 labels embed escaped quotes (\") inside a quoted string.
    //   { \"foo\": 1 } -> { foo: 1 }
    const unescaped = normalized.replace(/\\"/g, '"');
    return unescaped.replace(/"([A-Za-z_][\w-]*)"\s*:/g, '$1:');
}

export function escapeTitleForComment(title: string): string {
    return title.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Escape for text inside Mermaid "...". Do not double `\`; `\n` from normalizeLabel must stay a single backslash for line breaks. */
export function escapeLabelForMermaid(label: string): string {
    let normalized = beautifySingleNewlineLabel(normalizeLabel(label));
    normalized = beautifyInlineJsonish(normalized);
    return normalized.replace(/"/g, '\\"');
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
