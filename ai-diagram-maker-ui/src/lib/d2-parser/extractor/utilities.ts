
export function normalizeWhitespace(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
}
export function sanitizeForCompare(str: string): string {
    if (!str) return '';
    return normalizeWhitespace(
        str
            .toLowerCase()
            .replace(/[\"'`\\/\(\)\[\]\{\}:;,\.\*]/g, ' ')
            .replace(/[^\S\n]+/g, ' ')
    );
}
