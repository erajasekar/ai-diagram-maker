/**
 * Re-applies a color theme to existing D2 code.
 * Uses a direct source→target palette diff when the current theme is known,
 * avoiding the need to scan every theme palette.
 */

import { D2Code } from '@/lib/d2-document';
import type { ColorThemePalette } from '@/config/color-themes';

/**
 * Build a replacement map from sourcePalette colors → targetPalette colors.
 * Only maps keys that differ between the two palettes.
 */
function buildReplacementMap(
  sourcePalette: ColorThemePalette,
  targetPalette: ColorThemePalette
): Record<string, string> {
  const map: Record<string, string> = {};
  const paletteKeys = Object.keys(targetPalette) as (keyof ColorThemePalette)[];

  for (const key of paletteKeys) {
    const sourceColor = sourcePalette[key];
    const targetColor = targetPalette[key];

    if (sourceColor.toLowerCase() !== targetColor.toLowerCase()) {
      map[sourceColor] = targetColor;
    }
  }

  return map;
}

/**
 * Re-apply a color theme to existing D2 code.
 *
 * Scans all style properties in the D2 source and replaces color values
 * from sourcePalette with the corresponding values from targetPalette.
 *
 * @param d2Code - The current D2 source code
 * @param sourcePalette - The palette currently applied to the diagram (from DB)
 * @param targetPalette - The palette to switch to
 * @returns Updated D2 code with colors from the target palette
 *
 * @example
 * ```typescript
 * import { getThemeById } from '@/config/color-themes';
 *
 * const source = getThemeById('slate-blue').light;
 * const target = getThemeById('ocean-teal').light;
 * const updatedCode = reapplyColorTheme(d2Code, source, target);
 * ```
 */
export function reapplyColorTheme(
  d2Code: string,
  sourcePalette: ColorThemePalette,
  targetPalette: ColorThemePalette
): string {
  if (!d2Code) return d2Code;

  const replacements = buildReplacementMap(sourcePalette, targetPalette);
  if (Object.keys(replacements).length === 0) return d2Code;

  const doc = D2Code.parse(d2Code);
  doc.replaceValues(replacements);
  return doc.toString();
}

/**
 * Check if the D2 code contains any colors from the given palette.
 * Useful for determining if a "re-apply theme" action is relevant.
 */
export function hasThemeColors(d2Code: string, palette: ColorThemePalette): boolean {
  if (!d2Code) return false;

  const knownColors = new Set(
    Object.values(palette).map(c => c.toLowerCase())
  );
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
