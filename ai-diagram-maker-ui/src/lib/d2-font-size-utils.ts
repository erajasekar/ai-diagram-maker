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
    result = result.replace(/\*\*:\s*\{\s*style\.font-size:\s*\d+\s*\}\s*\n?/g, '');

    // Remove all edge font-size patterns
    EDGE_PATTERNS.forEach(pattern => {
        const escapedPattern = pattern
            .replace(/\(/g, '\\(')
            .replace(/\)/g, '\\)')
            .replace(/\[/g, '\\[')
            .replace(/\]/g, '\\]')
            .replace(/\*/g, '\\*')
            .replace(/->/g, '->\\s*');

        const regex = new RegExp(
            escapedPattern.replace(/\\\*/g, '\\*') + ':\\s*\\{\\s*style\\.font-size:\\s*\\d+\\s*\\}\\s*\\n?',
            'g'
        );
        result = result.replace(regex, '');
    });

    return result;
}

/**
 * Generates D2 font-size rules based on settings
 */
export function generateFontSizeRules(settings: FontSizeSettings): string {
    const rules: string[] = [];

    // Add node font-size rule
    if (settings.enableNodeFontSize && settings.nodeFontSize) {
        rules.push(`**: {
  style.font-size: ${settings.nodeFontSize}
}`);
    }

    // Add edge font-size rules for all patterns
    if (settings.enableEdgeFontSize && settings.edgeFontSize) {
        EDGE_PATTERNS.forEach(pattern => {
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
    const newRules = generateFontSizeRules(settings);

    if (newRules) {
        // Add new rules at the end of the code with proper spacing
        result = result.trimEnd();
        result += '\n\n' + newRules + '\n';
    }

    return result;
}
