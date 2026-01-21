/**
 * Title label formatting utilities for Draw.io
 */

/**
 * Title label formatter - handles markdown headings and italic
 */
export class TitleLabelFormatter {
    /**
     * Format title label to HTML (handles markdown headings and italic)
     */
    public format(label: string): string {
        const lines = this.splitAndCleanLines(label);
        const formatted = lines.map((line) => this.formatLine(line));
        return formatted.join('<br>');
    }

    /**
     * Split label into lines and clean whitespace
     */
    private splitAndCleanLines(label: string): string[] {
        return label
            .split(/\r?\n/)
            .map((l) => l.trim())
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
