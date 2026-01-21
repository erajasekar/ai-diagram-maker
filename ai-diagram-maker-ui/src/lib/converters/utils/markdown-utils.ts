/**
 * Markdown to HTML conversion utilities for Draw.io
 * Uses the 'marked' library for robust markdown parsing
 */

import { marked, type Renderer, type Tokens } from 'marked';

/**
 * Markdown rendering configuration constants
 */
const MARKDOWN_CONFIG = {
    headingBaseSize: 18,
    minFontSize: 12,
    headingSizeDecrement: 2,
} as const;

/**
 * Custom renderer configuration for Draw.io compatibility
 */
class DrawioMarkdownRenderer {
    private readonly renderer: Renderer;

    constructor() {
        this.renderer = new marked.Renderer();
        this.configureRenderer();
    }

    /**
     * Configure marked renderer with Draw.io-specific formatting
     */
    private configureRenderer(): void {
        this.renderer.heading = this.renderHeading.bind(this);
        this.renderer.listitem = this.renderListItem.bind(this);
        this.renderer.paragraph = this.renderParagraph.bind(this);
        this.renderer.codespan = this.renderCodeSpan.bind(this);
    }

    /**
     * Render heading with font sizes
     */
    private renderHeading({ tokens, depth }: Tokens.Heading): string {
        const text = tokens.map(t => t.raw).join('');
        const fontSize = this.calculateHeadingFontSize(depth);
        return `<b><font style="font-size: ${fontSize}px;">${text}</font></b><br>`;
    }

    /**
     * Calculate heading font size based on depth
     */
    private calculateHeadingFontSize(depth: number): number {
        const size = MARKDOWN_CONFIG.headingBaseSize - (depth - 1) * MARKDOWN_CONFIG.headingSizeDecrement;
        return Math.max(size, MARKDOWN_CONFIG.minFontSize);
    }

    /**
     * Render list item with bullet
     */
    private renderListItem({ tokens }: Tokens.ListItem): string {
        const text = tokens.map(t => t.raw).join('');
        return `• ${text}<br>`;
    }

    /**
     * Render paragraph without wrapping in <p> tags
     */
    private renderParagraph({ tokens }: Tokens.Paragraph): string {
        const text = tokens.map(t => t.raw).join('');
        return `${text}<br>`;
    }

    /**
     * Render code with Courier New font
     */
    private renderCodeSpan({ text }: Tokens.Codespan): string {
        return `<font face="Courier New">${text}</font>`;
    }

    /**
     * Get the configured renderer
     */
    public getRenderer(): Renderer {
        return this.renderer;
    }
}

/**
 * Markdown to HTML converter for Draw.io
 */
export class MarkdownToHtmlConverter {
    private readonly renderer: DrawioMarkdownRenderer;

    constructor() {
        this.renderer = new DrawioMarkdownRenderer();
        this.configureMarked();
    }

    /**
     * Configure marked library options
     */
    private configureMarked(): void {
        marked.setOptions({
            renderer: this.renderer.getRenderer(),
            breaks: true,
            gfm: true,
        });
    }

    /**
     * Convert markdown text to HTML for Draw.io
     */
    public convert(markdown: string): string {
        if (!markdown) return '';

        try {
            // Parse markdown to HTML
            let html = marked.parse(markdown, { async: false }) as string;

            // Clean up extra breaks and whitespace
            html = this.cleanupHtml(html);

            return html;
        } catch (error) {
            console.error('Markdown parsing error:', error);
            return markdown; // Fallback to raw text
        }
    }

    /**
     * Clean up HTML by removing extra breaks and whitespace
     */
    private cleanupHtml(html: string): string {
        return html
            .replace(/<br>\s*<br>/g, '<br>')
            .trim();
    }
}

/**
 * Title label formatter - handles markdown headings and italic
 */
export class TitleLabelFormatter {
    /**
     * Format title label to HTML (handles markdown headings and italic)
     */
    public format(label: string): string {
        const lines = this.splitAndCleanLines(label);
        const formatted = lines.map(line => this.formatLine(line));
        return formatted.join('<br>');
    }

    /**
     * Split label into lines and clean whitespace
     */
    private splitAndCleanLines(label: string): string[] {
        return label
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean);
    }

    /**
     * Format a single line with markdown patterns
     */
    private formatLine(line: string): string {
        // Try different formatting patterns in order
        const patterns: Array<{ regex: RegExp; format: (match: RegExpMatchArray) => string }> = [
            // Markdown headings: ### text
            { regex: /^#+\s*(.+)$/, format: (m) => m[1].trim() },
            // Italic with asterisk: *text*
            { regex: /^\*(.+)\*$/, format: (m) => `<i>${m[1].trim()}</i>` },
            // Italic with underscore: _text_
            { regex: /^_(.+)_$/, format: (m) => `<i>${m[1].trim()}</i>` },
        ];

        for (const pattern of patterns) {
            const match = line.match(pattern.regex);
            if (match) {
                return pattern.format(match);
            }
        }

        return line;
    }
}

// ========================================
// Legacy function exports for backward compatibility
// ========================================

/**
 * @deprecated Use MarkdownToHtmlConverter class instead
 */
export function convertMarkdownToHtml(markdown: string): string {
    const converter = new MarkdownToHtmlConverter();
    return converter.convert(markdown);
}

/**
 * @deprecated Use TitleLabelFormatter class instead
 */
export function formatTitleLabelToHtml(label: string): string {
    const formatter = new TitleLabelFormatter();
    return formatter.format(label);
}
