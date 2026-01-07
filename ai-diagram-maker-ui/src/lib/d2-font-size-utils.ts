/**
 * Utility functions for managing D2 font size settings
 */

import type { FontSizeSettings } from '@/types/font-size';
import { EDGE_PATTERNS, ARROW_TYPES } from './d2-parser/constants';
import {
    NODE_FONT_SIZE_REGEX,
    EDGE_FONT_SIZE_REGEX,
    NODE_FONT_SIZE_VALUE_REGEX,
    EDGE_FONT_SIZE_VALUE_REGEX,
    REMOVE_NODE_FONT_SIZE_REGEX,
    REMOVE_EDGE_FONT_SIZE_REGEX,
    LEFT_IDENTIFIER_REGEX,
    RIGHT_IDENTIFIER_REGEX,
} from './d2-parser/parser/regex-constants';

/**
 * Checks if a D2 code contains font-size rules (node or edge)
 */
export function hasFontSizeRules(d2Code: string): boolean {
    return NODE_FONT_SIZE_REGEX.test(d2Code) || EDGE_FONT_SIZE_REGEX.test(d2Code);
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
    const nodeMatch = d2Code.match(NODE_FONT_SIZE_VALUE_REGEX);
    if (nodeMatch) {
        settings.enableNodeFontSize = true;
        settings.nodeFontSize = nodeMatch[1];
    }

    // Check for edge font-size (any pattern)
    const edgeMatch = d2Code.match(EDGE_FONT_SIZE_VALUE_REGEX);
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

    // Remove node font-size rule blocks like: **: { style.font-size: 20 }
    result = result.replace(REMOVE_NODE_FONT_SIZE_REGEX, '');

    // Remove any edge font-size rule blocks like: (* -> *)[*]: { style.font-size: 12 }
    // This is intentionally permissive to cover formatting differences and
    // multiple selector variants, while only removing blocks that contain a style.font-size property.
    result = result.replace(REMOVE_EDGE_FONT_SIZE_REGEX, '');

    return result;
}

/**
 * Generates D2 font-size rules based on settings
 */
/**
 * Detect which edge selector patterns are present in the D2 code
 * Returns an array of the EDGE_PATTERNS that should be emitted.
 * Detects all 4 connection types: ->, --, <-, <->
 */
function detectEdgePatternsInCode(d2Code: string): string[] {
    const found: Set<string> = new Set();

    ARROW_TYPES.forEach(({ pattern, offset, baseIndex }) => {
        let idx = 0;
        while (true) {
            const arrowPos = d2Code.indexOf(pattern, idx);
            if (arrowPos === -1) break;

            // Skip if this is part of a longer arrow (e.g., '<-' inside '<->')
            if (pattern === '<-' && d2Code[arrowPos + 2] === '>') {
                idx = arrowPos + 1;
                continue;
            }

            // Left side: scan backwards to find an identifier token
            const leftSlice = d2Code.slice(0, arrowPos);
            const leftMatch = leftSlice.match(LEFT_IDENTIFIER_REGEX);
            // Right side: scan forwards to find an identifier token
            const rightSlice = d2Code.slice(arrowPos + offset);
            const rightMatch = rightSlice.match(RIGHT_IDENTIFIER_REGEX);

            const left = leftMatch ? leftMatch[1] : '';
            const right = rightMatch ? rightMatch[1] : '';
            const leftNested = left.includes('.');
            const rightNested = right.includes('.');

            if (!leftNested && !rightNested) found.add(EDGE_PATTERNS[baseIndex]);
            if (!leftNested && rightNested) found.add(EDGE_PATTERNS[baseIndex + 1]);
            if (leftNested && !rightNested) found.add(EDGE_PATTERNS[baseIndex + 2]);
            if (leftNested && rightNested) found.add(EDGE_PATTERNS[baseIndex + 3]);

            idx = arrowPos + offset;
        }
    });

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
