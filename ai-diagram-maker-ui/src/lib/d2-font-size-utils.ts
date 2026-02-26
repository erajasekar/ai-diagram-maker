/**
 * Utility functions for managing D2 font size settings
 */

import type { FontSizeSettings } from '@/types/font-size';
import { EDGE_PATTERNS, ARROW_TYPES } from './d2-parser/constants';
import {
    NODE_FONT_SIZE_REGEX,
    EDGE_FONT_SIZE_REGEX,
    NODE_FONT_SIZE_VALUE_REGEX,
    REMOVE_NODE_FONT_SIZE_REGEX,
    REMOVE_EDGE_FONT_SIZE_REGEX,
    LEFT_IDENTIFIER_REGEX,
    RIGHT_IDENTIFIER_REGEX,
    FORWARD_FONT_SIZE_REGEX,
    BACKWARD_FONT_SIZE_REGEX,
    UNDIRECTED_FONT_SIZE_REGEX,
    BIDIRECTIONAL_FONT_SIZE_REGEX,
} from './d2-parser/parser/regex-constants';

/**
 * Checks if a D2 code contains font-size rules (node or edge)
 */
export function hasFontSizeRules(d2Code: string): boolean {
    return NODE_FONT_SIZE_REGEX.test(d2Code) || EDGE_FONT_SIZE_REGEX.test(d2Code);
}

/**
 * Extracts current font size settings from D2 code.
 * For connections, picks the first found value from any connection type.
 */
export function extractFontSizeSettings(d2Code: string): Partial<FontSizeSettings> {
    const settings: Partial<FontSizeSettings> = {
        enableNodeFontSize: false,
        enableConnectionFontSize: false,
    };

    const nodeMatch = d2Code.match(NODE_FONT_SIZE_VALUE_REGEX);
    if (nodeMatch) {
        settings.enableNodeFontSize = true;
        settings.nodeFontSize = nodeMatch[1];
    }

    // Pick the first connection font-size value found from any arrow type
    const connectionRegexes = [FORWARD_FONT_SIZE_REGEX, UNDIRECTED_FONT_SIZE_REGEX, BACKWARD_FONT_SIZE_REGEX, BIDIRECTIONAL_FONT_SIZE_REGEX];
    for (const regex of connectionRegexes) {
        const match = d2Code.match(regex);
        if (match) {
            settings.enableConnectionFontSize = true;
            settings.connectionFontSize = match[1];
            break;
        }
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
 * Detect which arrow types are present in the D2 code
 * Returns an object indicating which connection types (forward, backward, undirected, bidirectional) exist
 */
export function detectArrowTypesInCode(d2Code: string): {
    forward: boolean;
    backward: boolean;
    undirected: boolean;
    bidirectional: boolean;
} {
    const result = {
        forward: false,
        backward: false,
        undirected: false,
        bidirectional: false,
    };

    ARROW_TYPES.forEach(({ pattern }) => {
        let idx = 0;
        while (true) {
            const arrowPos = d2Code.indexOf(pattern, idx);
            if (arrowPos === -1) break;

            // Skip if this is part of a longer arrow (e.g., '<-' inside '<->')
            if (pattern === '<-' && d2Code[arrowPos + 2] === '>') {
                idx = arrowPos + 1;
                continue;
            }

            // Found a valid arrow of this type
            if (pattern === '->') result.forward = true;
            else if (pattern === '--') result.undirected = true;
            else if (pattern === '<-') result.backward = true;
            else if (pattern === '<->') result.bidirectional = true;

            idx = arrowPos + pattern.length;
        }
    });

    return result;
}

/**
 * Detect which edge selector patterns are present in the D2 code
 * Returns an array of the EDGE_PATTERNS with their indices that should be emitted.
 * Detects all 4 connection types: ->, --, <-, <->
 */
function detectEdgePatternsInCode(d2Code: string): Array<{ pattern: string; index: number }> {
    const found: Array<{ pattern: string; index: number }> = [];
    const foundSet = new Set<string>();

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

            const addPattern = (relativeIndex: number) => {
                const absoluteIndex = baseIndex + relativeIndex;
                const edgePattern = EDGE_PATTERNS[absoluteIndex];
                if (!foundSet.has(edgePattern)) {
                    foundSet.add(edgePattern);
                    found.push({ pattern: edgePattern, index: absoluteIndex });
                }
            };

            if (!leftNested && !rightNested) addPattern(0);
            if (!leftNested && rightNested) addPattern(1);
            if (leftNested && !rightNested) addPattern(2);
            if (leftNested && rightNested) addPattern(3);

            idx = arrowPos + offset;
        }
    });

    return found.sort((a, b) => a.index - b.index);
}

export function generateFontSizeRules(settings: FontSizeSettings, d2Code?: string): string {
    const rules: string[] = [];

    if (settings.enableNodeFontSize && settings.nodeFontSize) {
        rules.push(`**: {
  style.font-size: ${settings.nodeFontSize}
}`);
    }

    // Apply the single connection font-size value to all detected arrow-type patterns
    if (d2Code && settings.enableConnectionFontSize && settings.connectionFontSize) {
        const patternsWithIndices = detectEdgePatternsInCode(d2Code);
        patternsWithIndices.forEach(({ pattern }) => {
            rules.push(`${pattern}: {
  style.font-size: ${settings.connectionFontSize}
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
        // Prepend new rules to the beginning of the code with proper spacing
        result = result.trimStart();
        result = newRules + '\n\n' + result;
    }

    return result;
}
