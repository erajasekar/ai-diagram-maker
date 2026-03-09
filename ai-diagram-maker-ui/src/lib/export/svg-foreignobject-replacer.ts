/**
 * Replaces D2 <foreignObject> elements (HTML markdown titles) with native SVG <text>
 * elements so that librsvg (used by sharp for server-side PNG conversion) can render them.
 *
 * librsvg does not support foreignObject; this preprocessing fixes title rendering
 * in server-side PNG export (v2 API).
 */

interface TextSegment {
  tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p";
  text: string;
  italic: boolean;
  bold: boolean;
}

/**
 * Extracts the D2 font-family prefix (e.g. d2-2996402539) from the SVG.
 * Fonts are defined as d2-{id}-font-regular, d2-{id}-font-semibold, etc.
 */
export function extractFontPrefix(svg: string): string {
  const match = svg.match(/d2-(\d+)-font-(?:regular|semibold|bold|italic)/);
  return match ? `d2-${match[1]}` : "d2-default";
}

/**
 * Parses inner HTML of a foreignObject into structured text segments.
 * Handles h1-h6, p, and inline em/strong.
 */
function parseForeignObjectHtml(html: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const blockRegex = /<(h[1-6]|p)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;

  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(html)) !== null) {
    const tag = blockMatch[1].toLowerCase() as TextSegment["tag"];
    const inner = blockMatch[2];

    // Split by inline elements to handle mixed content like <p>text <em>italic</em> more</p>
    const parts: { text: string; italic: boolean; bold: boolean }[] = [];

    // Process em and strong - extract each part
    const inlineRegex = /<(em|i|strong|b)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let inlineMatch: RegExpExecArray | null;

    while ((inlineMatch = inlineRegex.exec(inner)) !== null) {
      // Add text before this match
      const before = inner.substring(lastIndex, inlineMatch.index);
      if (before.trim()) {
        parts.push({ text: decodeEntities(before), italic: false, bold: false });
      }
      const inlineTag = (inlineMatch[1] ?? "").toLowerCase();
      const inlineText = inlineMatch[2] ?? "";
      const italic = inlineTag === "em" || inlineTag === "i";
      const bold = inlineTag === "strong" || inlineTag === "b";
      parts.push({ text: decodeEntities(inlineText), italic, bold });
      lastIndex = inlineMatch.index + inlineMatch[0].length;
    }
    // Add remaining text after last match
    if (lastIndex < inner.length) {
      const after = inner.substring(lastIndex);
      if (after.trim()) {
        parts.push({ text: decodeEntities(after), italic: false, bold: false });
      }
    }

    // If no inline parts were found, treat whole inner as one segment
    if (parts.length === 0) {
      const text = inner.replace(/<[^>]+>/g, "").trim();
      if (text) {
        segments.push({ tag, text: decodeEntities(text), italic: false, bold: false });
      }
    } else {
      // Combine parts into one segment per block; for SVG we emit one text with tspans
      const fullText = parts.map((p) => p.text).join("");
      if (fullText.trim()) {
        // Use first part's formatting as representative for simple cases
        const italic = parts.some((p) => p.italic);
        const bold = parts.some((p) => p.bold);
        segments.push({ tag, text: fullText, italic, bold });
      }
    }
  }

  return segments;
}

/**
 * Decodes common HTML entities in text.
 */
function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

/**
 * Escapes text for safe use inside SVG/XML.
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Font size and line advance for each block tag (matches D2 .md styles). */
const TAG_STYLES: Record<
  TextSegment["tag"],
  { fontSize: number; lineAdvance: number; fontVariant: "semibold" | "regular" }
> = {
  h1: { fontSize: 28, lineAdvance: 36, fontVariant: "semibold" },
  h2: { fontSize: 22, lineAdvance: 28, fontVariant: "semibold" },
  h3: { fontSize: 20, lineAdvance: 26, fontVariant: "semibold" },
  h4: { fontSize: 16, lineAdvance: 22, fontVariant: "semibold" },
  h5: { fontSize: 14, lineAdvance: 20, fontVariant: "semibold" },
  h6: { fontSize: 13, lineAdvance: 18, fontVariant: "semibold" },
  p: { fontSize: 16, lineAdvance: 22, fontVariant: "regular" },
};

/**
 * Builds native SVG <text> element to replace a foreignObject.
 */
function buildSvgTextReplacement(
  segments: TextSegment[],
  x: number,
  y: number,
  fontPrefix: string
): string {
  let currentY = y;
  const lines: string[] = [];

  for (const seg of segments) {
    const style = TAG_STYLES[seg.tag];
    const fontSize = style.fontSize;
    const fontFamily =
      seg.italic && seg.bold
        ? `${fontPrefix}-font-bold`
        : seg.italic
          ? `${fontPrefix}-font-italic`
          : seg.bold
            ? `${fontPrefix}-font-bold`
            : `${fontPrefix}-font-${style.fontVariant}`;

    const escaped = escapeXml(seg.text);
    const attrs = `x="${x}" y="${currentY}" font-family="${fontFamily}" font-size="${fontSize}" fill="#0A0F25"`;
    lines.push(`<text ${attrs}>${escaped}</text>`);
    currentY += style.lineAdvance;
  }

  return lines.join("");
}

/**
 * Replaces all <foreignObject> elements in the SVG with native SVG <text> elements.
 * Used before server-side PNG conversion (sharp/librsvg) since librsvg does not
 * support foreignObject.
 *
 * @param svg - Raw SVG markup (e.g. from D2 compiler)
 * @returns SVG string with foreignObject elements replaced by <text> elements
 */
export function replaceForeignObjectsWithSvgText(svg: string): string {
  const fontPrefix = extractFontPrefix(svg);

  // Match <foreignObject ...>...</foreignObject> (non-greedy to get innermost first)
  const foreignObjectRegex =
    /<foreignObject\s([^>]*)>([\s\S]*?)<\/foreignObject>/gi;

  return svg.replace(foreignObjectRegex, (_, attrs, innerHtml) => {
    const xMatch = attrs.match(/\bx=["']?([-\d.]+)["']?/);
    const yMatch = attrs.match(/\by=["']?([-\d.]+)["']?/);
    const x = xMatch ? parseFloat(xMatch[1]) : 0;
    const y = yMatch ? parseFloat(yMatch[1]) : 0;

    const segments = parseForeignObjectHtml(innerHtml);
    if (segments.length === 0) {
      return "";
    }

    // First line baseline: add font ascent (approx 0.8 * fontSize for first segment)
    const firstFontSize = TAG_STYLES[segments[0].tag].fontSize;
    const baselineY = y + Math.round(firstFontSize * 0.85);

    return buildSvgTextReplacement(segments, x, baselineY, fontPrefix);
  });
}
