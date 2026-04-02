import { normalizeLabel, stripOuterQuotes } from './string-utils';
import { collapseWhitespace } from '../shared/mermaid-utils';
import { WHITESPACE_RUN_REGEX } from '../shared/mermaid-regex';

function stripSimpleMarkdown(normalized: string): string {
    // `normalized` may contain Mermaid newlines (`\n`). Treat each line separately.
    const lines = normalized.split('\\n');
    const cleaned = lines.map((line) => {
        let s = line;
        // Headings: "# Title" -> "Title"
        s = s.replace(/^\s{0,3}#+\s+/, '');
        // Bold/italic: **foo** -> foo, *foo* -> foo, _foo_ -> foo
        s = s.replace(/\*\*([^*]+)\*\*/g, '$1');
        s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1$2');
        // Avoid applying underscore-italic stripping to HTML labels; it can
        // accidentally consume underscores across `<br/>` segments.
        if (!s.includes('<')) {
            s = s.replace(/(^|[^_])_([^_]+)_(?!_)/g, '$1$2');
        }
        // Inline code: `foo` -> foo
        s = s.replace(/`([^`]+)`/g, '$1');
        // Tighten common "Key :" spacing
        s = s.replace(/\s+:\s*/g, ': ');
        return s.trimEnd();
    });
    return cleaned.join('\\n');
}

function stripQuotesAroundSimpleTokens(normalized: string): string {
    // Remove quotes around simple tokens like "schema" or "aiFunctionOutput".
    // Keep quotes for multi-word values.
    return normalized
        .replace(/"([A-Za-z0-9_.:-]+)"/g, '$1')
        .replace(/'([A-Za-z0-9_.:-]+)'/g, '$1');
}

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
    return collapseWhitespace(title.replace(/\r?\n/g, ' ')).trim();
}

/** Escape for text inside Mermaid "...". Do not double `\`; `\n` from normalizeLabel must stay a single backslash for line breaks. */
export function escapeLabelForMermaid(label: string): string {
    let normalized = beautifySingleNewlineLabel(normalizeLabel(label));
    normalized = stripSimpleMarkdown(normalized);
    normalized = stripQuotesAroundSimpleTokens(normalized);
    normalized = beautifyInlineJsonish(normalized);
    normalized = normalized.trim();
    return normalized.replace(/"/g, '\\"');
}

/** Flowchart edge labels: single line (matches common Mermaid style); node labels may still use `\\n`. */
export function escapeEdgeLabelForMermaid(label: string): string {
    const t = stripOuterQuotes(label);
    // AI-style: keep user-authored newlines as HTML breaks.
    // D2 strings often encode line breaks as literal `\n`.
    const withBreaks = t
        .replace(/\\n/g, '<br/>')
        .replace(/\r?\n/g, '<br/>')
        .replace(/\s*<br\/>\s*/g, '<br/>')
        .trim();

    // Escape bare '&' for HTML labels (avoid double-escaping entities).
    const htmlSafe = withBreaks.replace(/&(?![a-zA-Z]+;|#\d+;)/g, '&amp;');
    return htmlSafe.replace(/"/g, '\\"');
}

/** Flowchart container (subgraph) labels: single line for readability/layout stability. */
export function escapeContainerLabelForMermaid(label: string): string {
    return stripOuterQuotes(label)
        .replace(/\\n/g, ' ')
        .replace(/\r?\n/g, ' ')
        .replace(WHITESPACE_RUN_REGEX, ' ')
        .trim()
        .replace(/"/g, '\\"');
}
