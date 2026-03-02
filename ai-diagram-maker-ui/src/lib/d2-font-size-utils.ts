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

    // Check for --> and <-- first (sequence diagram arrows, map to forward/backward)
    if (d2Code.includes('-->')) result.forward = true;
    if (d2Code.includes('<--')) result.backward = true;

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
            // Skip if -- is part of --> or <--
            if (pattern === '--' && (
                (arrowPos + 2 < d2Code.length && d2Code[arrowPos + 2] === '>') ||
                (arrowPos >= 1 && d2Code[arrowPos - 1] === '<')
            )) {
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
 * Get all edge selector patterns to emit for connection font-size.
 * Emits ALL 4 nesting variants for each detected arrow type to guarantee
 * full coverage (avoids brittle per-connection identifier extraction).
 */
function getEdgePatternsForFontSize(d2Code: string): string[] {
    const arrowTypes = detectArrowTypesInCode(d2Code);
    const patterns: string[] = [];

    // For each arrow type present, emit all 4 nesting patterns: (* X *), (* X *.*), (*.* X *), (*.* X *.*)
    if (arrowTypes.forward) {
        patterns.push(...EDGE_PATTERNS.slice(0, 4));
    }
    if (arrowTypes.undirected) {
        patterns.push(...EDGE_PATTERNS.slice(4, 8));
    }
    if (arrowTypes.backward) {
        patterns.push(...EDGE_PATTERNS.slice(8, 12));
    }
    if (arrowTypes.bidirectional) {
        patterns.push(...EDGE_PATTERNS.slice(12, 16));
    }

    return patterns;
}

export function generateFontSizeRules(settings: FontSizeSettings, d2Code?: string): string {
    const rules: string[] = [];

    if (settings.enableNodeFontSize && settings.nodeFontSize) {
        rules.push(`**: {
  style.font-size: ${settings.nodeFontSize}
}`);
    }

    // Apply the single connection font-size value to all edge patterns for detected arrow types
    if (d2Code && settings.enableConnectionFontSize && settings.connectionFontSize) {
        const patterns = getEdgePatternsForFontSize(d2Code);
        patterns.forEach((pattern) => {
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
