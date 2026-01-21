/**
 * Markdown to HTML conversion utilities for Draw.io
 * Simplified facade that delegates to specialized modules
 */

import { marked } from 'marked';
import { DrawioMarkdownRenderer } from './markdown-renderer';

// Re-export for external use
export { TitleLabelFormatter } from './title-formatter';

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
        return html.replace(/<br>\s*<br>/g, '<br>').trim();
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
    const { TitleLabelFormatter } = require('./title-formatter');
    const formatter = new TitleLabelFormatter();
    return formatter.format(label);
}
