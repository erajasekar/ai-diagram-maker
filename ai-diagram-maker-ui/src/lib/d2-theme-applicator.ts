/**
 * Re-applies a color theme to existing D2 code.
 * Auto-detects the actual source palette from the code's style lines so that
 * the replacement works correctly even when the DB-recorded theme ID doesn't
 * match the colors actually baked into the D2 source.
 */

import { D2Code } from '@/lib/d2-document';
import { ALL_THEMES, type ColorThemePalette } from '@/config/color-themes';

/**
 * Extracts all hex color values from style property lines in D2 code.
 * Used to detect which theme palette is actually baked into the source.
 */
function extractStyleColors(d2Code: string): Set<string> {
  const colors = new Set<string>();
  for (const line of d2Code.split('\n')) {
    const trimmed = line.trim();
    const isStyleProp = trimmed.startsWith('style.');
    const isColorProp =
      trimmed.startsWith('fill:') ||
      trimmed.startsWith('stroke:') ||
      trimmed.startsWith('font-color:') ||
      trimmed.startsWith('color:');
    if (!isStyleProp && !isColorProp) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const raw = trimmed.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '').toLowerCase();
    if (raw.startsWith('#')) colors.add(raw);
  }
  return colors;
}

/**
 * Detect the theme palette that best matches the colors actually present in
 * the D2 code's style properties. Falls back to hintPalette when the code
 * contains no recognisable palette colors (e.g. compile-time-only theming).
 */
function detectActualSourcePalette(
  d2Code: string,
  hintPalette: ColorThemePalette
): { palette: ColorThemePalette; matchCount: number } {
  const colorsInCode = extractStyleColors(d2Code);
  if (colorsInCode.size === 0) return { palette: hintPalette, matchCount: 0 };

  let bestMatchCount = 0;
  let bestPalette = hintPalette;

  for (const theme of ALL_THEMES) {
    for (const mode of ['light', 'dark'] as const) {
      const palette = theme[mode];
      const paletteColors = new Set(Object.values(palette).map(c => c.toLowerCase()));
      let matches = 0;
      for (const color of colorsInCode) {
        if (paletteColors.has(color)) matches++;
      }
      if (matches > bestMatchCount) {
        bestMatchCount = matches;
        bestPalette = palette;
      }
    }
  }

  return { palette: bestPalette, matchCount: bestMatchCount };
}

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

  // Auto-detect the palette actually baked into the code so replacement works
  // correctly even when the DB-recorded theme doesn't match the code colors.
  const { palette: actualSource, matchCount } = detectActualSourcePalette(d2Code, sourcePalette);

  const replacements = buildReplacementMap(actualSource, targetPalette);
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
