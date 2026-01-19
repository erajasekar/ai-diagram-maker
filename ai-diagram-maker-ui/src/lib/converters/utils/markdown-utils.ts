/**
 * Markdown to HTML conversion utilities for Draw.io
 * Handles headings, bold, italic, lists, and inline formatting
 */

/**
 * Markdown heading base font size
 */
const MARKDOWN_HEADING_BASE_SIZE = 18;
const MARKDOWN_MIN_FONT_SIZE = 12;

/**
 * Convert markdown text to HTML for Draw.io
 * Handles headings, bold, italic, lists, and inline formatting
 */
export function convertMarkdownToHtml(markdown: string): string {
    if (!markdown) return '';

    const lines = markdown.split(/\r?\n/);
    const htmlParts: string[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (!trimmed) {
            // Empty lines become breaks
            if (htmlParts.length > 0) {
                htmlParts.push('<br>');
            }
            continue;
        }

        // Handle headings (# Heading)
        const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const text = processInlineMarkdown(headingMatch[2]);
            const fontSize = Math.max(MARKDOWN_HEADING_BASE_SIZE - (level - 1) * 2, MARKDOWN_MIN_FONT_SIZE);
            htmlParts.push(`<b><font style="font-size: ${fontSize}px;">${text}</font></b>`);
            continue;
        }

        // Handle list items (- Item or * Item)
        if (trimmed.match(/^[-*]\s+/)) {
            const text = processInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''));
            htmlParts.push(`• ${text}`);
            continue;
        }

        // Regular line with inline markdown processing
        htmlParts.push(processInlineMarkdown(trimmed));
    }

    return htmlParts.join('<br>');
}

/**
 * Process inline markdown formatting (bold, italic, code)
 */
export function processInlineMarkdown(text: string): string {
    let result = text;

    // Bold: **text** or __text__
    result = result.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    result = result.replace(/__(.+?)__/g, '<b>$1</b>');

    // Italic: *text* or _text_ (but not within words)
    result = result.replace(/(?<!\w)\*(.+?)\*(?!\w)/g, '<i>$1</i>');
    result = result.replace(/(?<!\w)_(.+?)_(?!\w)/g, '<i>$1</i>');

    // Inline code: `code`
    result = result.replace(/`(.+?)`/g, '<font face="Courier New">$1</font>');

    return result;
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
