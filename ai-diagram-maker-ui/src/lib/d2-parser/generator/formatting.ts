/**
 * Formats a style value for D2 code generation
 * Adds quotes around strings with spaces or special characters
 */
export function formatD2StyleValue(value: string | number | boolean | undefined): string {
    if (value === undefined) {
        return '';
    }

    if (typeof value === 'string') {
        // Add quotes if value contains spaces or special characters
        if (value.includes(' ') || value.includes('#') || value.includes(',')) {
            return `"${value}"`;
        }
        return value;
    }

    return String(value);
}
