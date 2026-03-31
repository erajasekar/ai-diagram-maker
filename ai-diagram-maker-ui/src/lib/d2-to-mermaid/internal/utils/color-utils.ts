import { stripOuterQuotes } from './string-utils';

export function parseHexColorToRgb(color: string): { r: number; g: number; b: number } | null {
    const c = stripOuterQuotes(color).trim();
    if (!c.startsWith('#')) return null;
    const hex = c.slice(1);
    if (hex.length === 3) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        if ([r, g, b].some((v) => Number.isNaN(v))) return null;
        return { r, g, b };
    }
    if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        if ([r, g, b].some((v) => Number.isNaN(v))) return null;
        return { r, g, b };
    }
    return null;
}

export function pickReadableTextColor(backgroundFill: string): string | null {
    const rgb = parseHexColorToRgb(backgroundFill);
    if (!rgb) return null;

    const srgbToLinear = (channel: number) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };

    const R = srgbToLinear(rgb.r);
    const G = srgbToLinear(rgb.g);
    const B = srgbToLinear(rgb.b);
    const luminance = 0.2126 * R + 0.7152 * G + 0.0722 * B;

    // Choose whichever yields higher contrast ratio.
    const contrastWithBlack = (luminance + 0.05) / 0.05;
    const contrastWithWhite = 1.05 / (luminance + 0.05);
    return contrastWithWhite >= contrastWithBlack ? '#ffffff' : '#000000';
}
