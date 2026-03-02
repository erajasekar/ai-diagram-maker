/**
 * Utility functions for D2 style.shadow (nodes) and style.animated (connections).
 * Reuses the same edge pattern detection as font-size for consistency.
 */

import { EDGE_PATTERNS } from './d2-parser/constants';
import { detectArrowTypesInCode } from './d2-font-size-utils';
import {
    REMOVE_NODE_SHADOW_REGEX,
    REMOVE_EDGE_ANIMATED_REGEX,
    NODE_SHADOW_REGEX,
    EDGE_ANIMATED_REGEX,
} from './d2-parser/parser/regex-constants';

function getEdgePatternsForAnimated(d2Code: string): string[] {
    const arrowTypes = detectArrowTypesInCode(d2Code);
    const patterns: string[] = [];
    if (arrowTypes.forward) patterns.push(...EDGE_PATTERNS.slice(0, 4));
    if (arrowTypes.undirected) patterns.push(...EDGE_PATTERNS.slice(4, 8));
    if (arrowTypes.backward) patterns.push(...EDGE_PATTERNS.slice(8, 12));
    if (arrowTypes.bidirectional) patterns.push(...EDGE_PATTERNS.slice(12, 16));
    return patterns;
}

/**
 * Checks if D2 code has a node shadow rule (style.shadow: true)
 */
export function hasShadowInD2Code(d2Code: string): boolean {
    return NODE_SHADOW_REGEX.test(d2Code);
}

/**
 * Checks if D2 code has an edge animated rule (style.animated: true)
 */
export function hasAnimatedInD2Code(d2Code: string): boolean {
    return EDGE_ANIMATED_REGEX.test(d2Code);
}

/**
 * Removes existing shadow and animated rules, then adds new ones if enabled.
 */
export function applyShadowAndAnimatedToD2Code(
    d2Code: string,
    shadow: boolean,
    animated: boolean
): string {
    let result = d2Code;

    result = result.replace(REMOVE_NODE_SHADOW_REGEX, '');
    result = result.replace(REMOVE_EDGE_ANIMATED_REGEX, '');

    const rules: string[] = [];

    if (shadow) {
        rules.push(`**: {
  style.shadow: true
}`);
    }

    if (animated) {
        const patterns = getEdgePatternsForAnimated(result);
        patterns.forEach((pattern) => {
            rules.push(`${pattern}: {
  style.animated: true
}`);
        });
    }

    if (rules.length > 0) {
        result = result.trimStart();
        result = rules.join('\n\n') + '\n\n' + result;
    }

    return result;
}
