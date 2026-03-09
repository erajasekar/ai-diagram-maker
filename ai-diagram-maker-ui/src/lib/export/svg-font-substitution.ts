/**
 * Substitutes D2 custom font-family names with real font names + weight/style
 * so that resvg-js can render text correctly.
 *
 * resvg-js does not parse @font-face rules from SVG <style> blocks. We must
 * replace D2's scoped font names (d2-{id}-font-*) with actual font family names
 * that match our bundled font files, and add font-weight/font-style where needed.
 */

const SOURCE_SANS_3 = "Source Sans 3";
const SOURCE_CODE_PRO = "Source Code Pro";

/** D2 font variant -> replacement config for CSS and XML */
const VARIANT_MAP = {
  regular: { family: SOURCE_SANS_3, weight: 400, style: null as string | null },
  semibold: { family: SOURCE_SANS_3, weight: 600, style: null as string | null },
  bold: { family: SOURCE_SANS_3, weight: 700, style: null as string | null },
  italic: { family: SOURCE_SANS_3, weight: 400, style: "italic" as string | null },
  mono: { family: SOURCE_CODE_PRO, weight: 400, style: null as string | null },
} as const;

type Variant = keyof typeof VARIANT_MAP;

/**
 * Replaces a font-family reference in CSS context.
 * Handles: font-family: "d2-123-font-regular" or font-family: d2-123-font-regular
 */
function replaceCssFontFamily(svg: string): string {
  let result = svg;
  for (const variant of Object.keys(VARIANT_MAP) as Variant[]) {
    const config = VARIANT_MAP[variant];
    const d2Pattern = new RegExp(
      `font-family\\s*:\\s*["']?d2-\\d+-font-${variant}["']?`,
      "gi"
    );
    const extra: string[] = [`font-family: "${config.family}"`];
    if (config.weight !== 400) extra.push(`font-weight: ${config.weight}`);
    if (config.style) extra.push(`font-style: ${config.style}`);
    result = result.replace(d2Pattern, extra.join("; "));
  }
  return result;
}

/**
 * Replaces a font-family attribute in XML context.
 * Handles: font-family="d2-123-font-regular"
 */
function replaceXmlFontFamily(svg: string): string {
  let result = svg;
  for (const variant of Object.keys(VARIANT_MAP) as Variant[]) {
    const config = VARIANT_MAP[variant];
    const d2Pattern = new RegExp(
      `font-family=["']d2-\\d+-font-${variant}["']`,
      "gi"
    );
    const parts: string[] = [`font-family="${config.family}"`];
    if (config.weight !== 400) parts.push(`font-weight="${config.weight}"`);
    if (config.style) parts.push(`font-style="${config.style}"`);
    result = result.replace(d2Pattern, parts.join(" "));
  }
  return result;
}

/**
 * Strips @font-face rules with base64 data URIs from the SVG.
 * resvg-js ignores them; removing reduces parse payload and improves perf.
 */
function stripFontFaceRules(svg: string): string {
  return svg.replace(
    /@font-face\s*\{[^}]*url\s*\(\s*["']?data:[^"')]+["']?\s*\)[^}]*\}/gi,
    ""
  );
}

/**
 * Substitutes D2 custom font-family names with real font names and adds
 * font-weight/font-style where needed. Optionally strips @font-face blocks.
 *
 * @param svg - SVG markup (e.g. from D2 compiler, after foreignObject replacement)
 * @param stripEmbeddedFonts - If true, remove @font-face rules (default: true)
 * @returns SVG with font names substituted for resvg-js compatibility
 */
export function substituteD2Fonts(
  svg: string,
  stripEmbeddedFonts = true
): string {
  let result = replaceCssFontFamily(svg);
  result = replaceXmlFontFamily(result);
  if (stripEmbeddedFonts) {
    result = stripFontFaceRules(result);
  }
  return result;
}
