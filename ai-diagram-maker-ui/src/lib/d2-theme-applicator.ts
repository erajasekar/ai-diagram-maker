/**
 * Re-applies a color theme to existing D2 code.
 * Builds a substitution map from all known theme palettes to the target palette,
 * then uses D2Code.replaceValues() for safe, style-property-only replacement.
 */

import { D2Code } from '@/lib/d2-document';
import type { ColorThemePalette } from '@/config/color-themes';
import { ALL_THEMES } from '@/config/color-themes';

/**
 * Collect every unique color value across all palettes (light + dark)
 * so we can recognize colors from ANY theme, not just the "current" one.
 */
function collectAllKnownColors(): Set<string> {
  const colors = new Set<string>();
  for (const theme of ALL_THEMES) {
    for (const palette of [theme.light, theme.dark]) {
      for (const value of Object.values(palette)) {
        colors.add(value.toLowerCase());
      }
    }
  }
  return colors;
}

/**
 * Build a replacement map from all known theme colors to the target palette.
 *
 * For each semantic role (primaryFill, primaryStroke, etc.), maps the
 * color values from every other palette (light + dark) to the corresponding
 * value in the target palette. This handles re-theming regardless of
 * which palette the diagram was originally generated with.
 */
function buildReplacementMap(targetPalette: ColorThemePalette): Record<string, string> {
  const map: Record<string, string> = {};
  const paletteKeys = Object.keys(targetPalette) as (keyof ColorThemePalette)[];

  for (const theme of ALL_THEMES) {
    for (const sourcePalette of [theme.light, theme.dark]) {
      for (const key of paletteKeys) {
        const sourceColor = sourcePalette[key];
        const targetColor = targetPalette[key];

        // Don't add identity mappings
        if (sourceColor.toLowerCase() !== targetColor.toLowerCase()) {
          map[sourceColor] = targetColor;
        }
      }
    }
  }

  return map;
}

/**
 * Re-apply a color theme to existing D2 code.
 *
 * Scans all style properties in the D2 source and replaces color values
 * that belong to any known theme palette with the corresponding values
 * from the target palette.
 *
 * @param d2Code - The current D2 source code
 * @param targetPalette - The palette to apply (e.g., getThemeById('ocean-teal').light)
 * @returns Updated D2 code with colors from the target palette
 *
 * @example
 * ```typescript
 * import { getThemeById } from '@/config/color-themes';
 *
 * const newPalette = getThemeById('ocean-teal').light;
 * const updatedCode = reapplyColorTheme(d2Code, newPalette);
 * ```
 */
export function reapplyColorTheme(d2Code: string, targetPalette: ColorThemePalette): string {
  if (!d2Code) return d2Code;

  const replacements = buildReplacementMap(targetPalette);
  if (Object.keys(replacements).length === 0) return d2Code;

  const doc = D2Code.parse(d2Code);
  doc.replaceValues(replacements);
  return doc.toString();
}

/**
 * Check if the D2 code contains any colors from known theme palettes.
 * Useful for determining if a "re-apply theme" action is relevant.
 */
export function hasThemeColors(d2Code: string): boolean {
  if (!d2Code) return false;

  const knownColors = collectAllKnownColors();
  const lines = d2Code.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('style.') && !trimmed.startsWith('fill:') &&
        !trimmed.startsWith('stroke:') && !trimmed.startsWith('font-color:')) {
      continue;
    }
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const rawValue = trimmed.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '').toLowerCase();
    if (knownColors.has(rawValue)) return true;
  }

  return false;
}
