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
        enableForwardFontSize: false,
        enableBackwardFontSize: false,
        enableUndirectedFontSize: false,
        enableBidirectionalFontSize: false,
    };

    // Check for node font-size
    const nodeMatch = d2Code.match(NODE_FONT_SIZE_VALUE_REGEX);
    if (nodeMatch) {
        settings.enableNodeFontSize = true;
        settings.nodeFontSize = nodeMatch[1];
    }

    // Extract font-size for each connection type
    // Forward arrows (->): patterns at indices 0-3
    const forwardPattern = /\(\*\s*->\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;
    const forwardMatch = d2Code.match(forwardPattern);
    if (forwardMatch) {
        settings.enableForwardFontSize = true;
        settings.forwardFontSize = forwardMatch[1];
    }

    // Undirected connections (--): patterns at indices 4-7
    const undirectedPattern = /\(\*\s*--\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;
    const undirectedMatch = d2Code.match(undirectedPattern);
    if (undirectedMatch) {
        settings.enableUndirectedFontSize = true;
        settings.undirectedFontSize = undirectedMatch[1];
    }

    // Backward arrows (<-): patterns at indices 8-11
    const backwardPattern = /\(\*\s*<-\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;
    const backwardMatch = d2Code.match(backwardPattern);
    if (backwardMatch) {
        settings.enableBackwardFontSize = true;
        settings.backwardFontSize = backwardMatch[1];
    }

    // Bidirectional arrows (<->): patterns at indices 12-15
    const bidirectionalPattern = /\(\*\s*<->\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;
    const bidirectionalMatch = d2Code.match(bidirectionalPattern);
    if (bidirectionalMatch) {
        settings.enableBidirectionalFontSize = true;
        settings.bidirectionalFontSize = bidirectionalMatch[1];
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

    // Add node font-size rule
    if (settings.enableNodeFontSize && settings.nodeFontSize) {
        rules.push(`**: {
  style.font-size: ${settings.nodeFontSize}
}`);
    }

    // Add edge font-size rules for each connection type separately
    // Only emit patterns for connection types that:
    // 1. The user has enabled (has a font size value)
    // 2. Actually exist in the D2 code

    if (d2Code) {
        const patternsWithIndices = detectEdgePatternsInCode(d2Code);

        // Forward arrows (->): indices 0-3
        if (settings.enableForwardFontSize && settings.forwardFontSize) {
            const forwardPatterns = patternsWithIndices.filter(p => p.index >= 0 && p.index < 4);
            forwardPatterns.forEach(({ pattern }) => {
                rules.push(`${pattern}: {
  style.font-size: ${settings.forwardFontSize}
}`);
            });
        }

        // Undirected (--): indices 4-7
        if (settings.enableUndirectedFontSize && settings.undirectedFontSize) {
            const undirectedPatterns = patternsWithIndices.filter(p => p.index >= 4 && p.index < 8);
            undirectedPatterns.forEach(({ pattern }) => {
                rules.push(`${pattern}: {
  style.font-size: ${settings.undirectedFontSize}
}`);
            });
        }

        // Backward (<-): indices 8-11
        if (settings.enableBackwardFontSize && settings.backwardFontSize) {
            const backwardPatterns = patternsWithIndices.filter(p => p.index >= 8 && p.index < 12);
            backwardPatterns.forEach(({ pattern }) => {
                rules.push(`${pattern}: {
  style.font-size: ${settings.backwardFontSize}
}`);
            });
        }

        // Bidirectional (<->): indices 12-15
        if (settings.enableBidirectionalFontSize && settings.bidirectionalFontSize) {
            const bidirectionalPatterns = patternsWithIndices.filter(p => p.index >= 12 && p.index < 16);
            bidirectionalPatterns.forEach(({ pattern }) => {
                rules.push(`${pattern}: {
  style.font-size: ${settings.bidirectionalFontSize}
}`);
            });
        }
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
