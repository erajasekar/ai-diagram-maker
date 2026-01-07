/**
 * Utility functions for managing D2 font size settings
 */

import type { FontSizeSettings } from '@/components/canvas/FontSizeEditor';

/**
 * Patterns for edge font-size rules based on D2 edge connection syntax
 */
const EDGE_PATTERNS = [
    '(* -> *)[*]',        // Direct connections: a -> b
    '(* -> *.*)[*]',      // To nested: a -> container.b
    '(*.* -> *)[*]',      // From nested: container.a -> b
    '(*.* -> *.*)[*]',    // Between nested: container1.a -> container2.b
];

/**
 * Checks if a D2 code contains font-size rules (node or edge)
 */
export function hasFontSizeRules(d2Code: string): boolean {
    const nodeFontSizePattern = /\*\*:\s*\{[^}]*style\.font-size:/;
    const edgeFontSizePattern = /\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{[^}]*style\.font-size:/;

    return nodeFontSizePattern.test(d2Code) || edgeFontSizePattern.test(d2Code);
}

/**
 * Extracts current font size settings from D2 code
 */
export function extractFontSizeSettings(d2Code: string): Partial<FontSizeSettings> {
    const settings: Partial<FontSizeSettings> = {
        enableNodeFontSize: false,
        enableEdgeFontSize: false,
    };

    // Check for node font-size
    const nodeMatch = d2Code.match(/\*\*:\s*\{\s*style\.font-size:\s*(\d+)/);
    if (nodeMatch) {
        settings.enableNodeFontSize = true;
        settings.nodeFontSize = nodeMatch[1];
    }

    // Check for edge font-size (any pattern)
    const edgeMatch = d2Code.match(/\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/);
    if (edgeMatch) {
        settings.enableEdgeFontSize = true;
        settings.edgeFontSize = edgeMatch[1];
    }

    return settings;
}

/**
 * Removes all existing font-size rules from D2 code
 */
export function removeFontSizeRules(d2Code: string): string {
    let result = d2Code;

    // Remove node font-size rule
    // Remove node font-size rule blocks like:
    // **: { style.font-size: 20 }
    result = result.replace(/\*\*:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g, '');

    // Remove any edge font-size rule blocks like:
    // (something -> something)[*]: { style.font-size: 12 }
    // This is intentionally permissive to cover formatting differences and
    // multiple selector variants, while only removing blocks that contain
    // a style.font-size property.
    result = result.replace(/\([^\)]*\)\[\*\]:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g, '');

    // Also remove selectors that may include nested selectors with dots,
    // e.g. (*.* -> *.*)[*]: { style.font-size: 8 }
    result = result.replace(/\([^\)]*\)\[\*\]:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g, '');

    return result;
}

/**
 * Generates D2 font-size rules based on settings
 */
/**
 * Detect which edge selector patterns are present in the D2 code
 * Returns an array of the EDGE_PATTERNS that should be emitted.
 */
function detectEdgePatternsInCode(d2Code: string): string[] {
    const found: Set<string> = new Set();

    // Walk through all occurrences of '->' and inspect the nearest identifier
    // tokens to the left and right. This is intentionally permissive but
    // focused on detecting whether identifiers contain a dot (nested).
    let idx = 0;
    while (true) {
        const arrowPos = d2Code.indexOf('->', idx);
        if (arrowPos === -1) break;

        // Left side: scan backwards to find an identifier token
        const leftSlice = d2Code.slice(0, arrowPos);
        const leftMatch = leftSlice.match(/([A-Za-z0-9_@\-.$]+(?:\.[A-Za-z0-9_@\-.$]+)*)\s*$/);
        // Right side: scan forwards to find an identifier token
        const rightSlice = d2Code.slice(arrowPos + 2);
        const rightMatch = rightSlice.match(/^\s*([A-Za-z0-9_@\-.$]+(?:\.[A-Za-z0-9_@\-.$]+)*)/);

        const left = leftMatch ? leftMatch[1] : '';
        const right = rightMatch ? rightMatch[1] : '';
        const leftNested = left.includes('.');
        const rightNested = right.includes('.');

        if (!leftNested && !rightNested) found.add(EDGE_PATTERNS[0]);
        if (!leftNested && rightNested) found.add(EDGE_PATTERNS[1]);
        if (leftNested && !rightNested) found.add(EDGE_PATTERNS[2]);
        if (leftNested && rightNested) found.add(EDGE_PATTERNS[3]);

        idx = arrowPos + 2;
    }

    return Array.from(found);
}

export function generateFontSizeRules(settings: FontSizeSettings, d2Code?: string): string {
    const rules: string[] = [];

    // Add node font-size rule
    if (settings.enableNodeFontSize && settings.nodeFontSize) {
        rules.push(`**: {
  style.font-size: ${settings.nodeFontSize}
}`);
    }

    // Add edge font-size rules only for patterns that exist in the code
    if (settings.enableEdgeFontSize && settings.edgeFontSize) {
        const patternsToEmit = d2Code ? detectEdgePatternsInCode(d2Code) : EDGE_PATTERNS;
        patternsToEmit.forEach(pattern => {
            rules.push(`${pattern}: {
  style.font-size: ${settings.edgeFontSize}
}`);
        });
    }

    return rules.join('\n\n');
}

/**
 * Applies font-size settings to D2 code
 * Removes existing font-size rules and adds new ones if enabled
 */
export function applyFontSizeToD2Code(d2Code: string, settings: FontSizeSettings): string {
    // Remove existing font-size rules
    let result = removeFontSizeRules(d2Code);

    // Generate new font-size rules
    const newRules = generateFontSizeRules(settings, d2Code);

    if (newRules) {
        // Add new rules at the end of the code with proper spacing
        result = result.trimEnd();
        result += '\n\n' + newRules + '\n';
    }

    return result;
}
