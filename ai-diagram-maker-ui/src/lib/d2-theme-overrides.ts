import type { ColorThemePalette } from '@/config/color-themes';

/**
 * Injects a d2 `vars: { d2-config: { theme-overrides } }` block into d2 code
 * before compilation in dark mode.
 *
 * This causes d2 to bake the correct colors directly into the SVG's CSS and
 * presentation attributes, fixing the background rect (N7), title/text (N1),
 * connections/arrows (B1), and edge labels (N2) for both browser rendering
 * and SVG/PNG exports.
 *
 * The injection is compile-time only — the original d2 code stored in the
 * database is never modified.
 */
export function injectThemeOverrides(
  d2Code: string,
  palette: ColorThemePalette,
  colorMode: 'light' | 'dark'
): string {
  if (colorMode !== 'dark') return d2Code;

  // Skip if the user has already defined d2-config vars to avoid conflicts
  if (d2Code.includes('d2-config:')) return d2Code;

  const { canvasBg, textPrimary, edgeColor } = palette;

  console.log(`[RAJA] injectThemeOverrides: mode=${colorMode} N7(canvasBg)=${canvasBg} N1(textPrimary)=${textPrimary} N2/B1(edgeColor)=${edgeColor}`);

  const varsBlock = `vars: {
  d2-config: {
    theme-overrides: {
      N7: "${canvasBg}"
      N1: "${textPrimary}"
      N2: "${edgeColor}"
      B1: "${edgeColor}"
    }
  }
}

`;

  return varsBlock + d2Code;
}
