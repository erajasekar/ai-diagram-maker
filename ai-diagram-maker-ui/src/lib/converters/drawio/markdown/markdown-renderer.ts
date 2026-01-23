/**
 * Custom markdown renderer for Draw.io compatibility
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
export class DrawioMarkdownRenderer {
    private readonly renderer: Renderer;

    constructor() {
        this.renderer = new marked.Renderer();
        this.configureRenderer();
    }

    private renderInline(tokens: Array<any>): string {
        return marked.Parser.parseInline(tokens) as string;
    }

    /**
     * Configure marked renderer with Draw.io-specific formatting
     */
    private configureRenderer(): void {
        this.renderer.heading = this.renderHeading.bind(this);
        this.renderer.list = this.renderList.bind(this);
        this.renderer.listitem = this.renderListItem.bind(this);
        this.renderer.paragraph = this.renderParagraph.bind(this);
        this.renderer.codespan = this.renderCodeSpan.bind(this);
    }

    /**
     * Render heading with font sizes
     */
    private renderHeading({ tokens, depth }: Tokens.Heading): string {
        const text = this.renderInline(tokens);
        const fontSize = this.calculateHeadingFontSize(depth);
        return `<b><font style="font-size: ${fontSize}px;">${text}</font></b><br>`;
    }

    private renderList(token: any): string {
        const tag = token.ordered ? 'ol' : 'ul';
        const body = Array.isArray(token.items)
            ? token.items.map((item: any) => this.renderListItem(item)).join('')
            : '';

        return `<${tag}>${body}</${tag}><br>`;
    }

    /**
     * Calculate heading font size based on depth
     */
    private calculateHeadingFontSize(depth: number): number {
        const size =
            MARKDOWN_CONFIG.headingBaseSize - (depth - 1) * MARKDOWN_CONFIG.headingSizeDecrement;
        return Math.max(size, MARKDOWN_CONFIG.minFontSize);
    }

    /**
     * Render list item with bullet
     */
    private renderListItem({ tokens }: Tokens.ListItem): string {
        const text = this.renderInline(tokens);
        return `<li>${text}</li>`;
    }

    /**
     * Render paragraph without wrapping in <p> tags
     */
    private renderParagraph({ tokens }: Tokens.Paragraph): string {
        const text = this.renderInline(tokens);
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
