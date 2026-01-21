/**
 * Markdown to HTML conversion utilities for Draw.io
 * Uses the 'marked' library for robust markdown parsing
 */

import { marked } from 'marked';

/**
 * Markdown heading base font size
 */
const MARKDOWN_HEADING_BASE_SIZE = 18;
const MARKDOWN_MIN_FONT_SIZE = 12;

/**
 * Configure marked for Draw.io compatibility
 */
const markedRenderer = new marked.Renderer();

// Customize heading rendering with font sizes
markedRenderer.heading = ({ tokens, depth }) => {
    const text = tokens.map(t => t.raw).join('');
    const fontSize = Math.max(MARKDOWN_HEADING_BASE_SIZE - (depth - 1) * 2, MARKDOWN_MIN_FONT_SIZE);
    return `<b><font style="font-size: ${fontSize}px;">${text}</font></b><br>`;
};

// Customize list item rendering
markedRenderer.listitem = ({ tokens }) => {
    const text = tokens.map(t => t.raw).join('');
    return `• ${text}<br>`;
};

// Customize paragraph rendering (avoid wrapping in <p> tags)
markedRenderer.paragraph = ({ tokens }) => {
    const text = tokens.map(t => t.raw).join('');
    return `${text}<br>`;
};

// Customize code rendering for Draw.io
markedRenderer.codespan = ({ text }) => {
    return `<font face="Courier New">${text}</font>`;
};

// Configure marked options
marked.setOptions({
    renderer: markedRenderer,
    breaks: true,
    gfm: true,
});

/**
 * Convert markdown text to HTML for Draw.io
 * Uses the 'marked' library for robust markdown parsing
 */
export function convertMarkdownToHtml(markdown: string): string {
    if (!markdown) return '';

    try {
        // Parse markdown to HTML
        let html = marked.parse(markdown, { async: false }) as string;

        // Clean up extra breaks and whitespace
        html = html.replace(/<br>\s*<br>/g, '<br>');
        html = html.trim();

        return html;
    } catch (error) {
        console.error('Markdown parsing error:', error);
        return markdown; // Fallback to raw text
    }
}

/**
 * Format title label to HTML (handles markdown headings and italic)
 */
export function formatTitleLabelToHtml(label: string): string {
    const lines = label
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    const formatted = lines.map((line) => {
        // markdown headings
        const heading = line.match(/^#+\s*(.+)$/);
        if (heading) return heading[1].trim();

        // italic: *text*
        const italicStar = line.match(/^\*(.+)\*$/);
        if (italicStar) return `<i>${italicStar[1].trim()}</i>`;

        // italic: _text_
        const italicUnderscore = line.match(/^_(.+)_$/);
        if (italicUnderscore) return `<i>${italicUnderscore[1].trim()}</i>`;

        return line;
    });

    return formatted.join('<br>');
}
