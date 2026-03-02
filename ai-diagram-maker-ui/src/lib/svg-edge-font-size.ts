/**
 * SVG post-processor for connection/edge label font-size.
 * D2's glob rules (e.g. (* -> *)[*]: { style.font-size: 22 }) are not applied
 * to edge labels in the rendered SVG. This module patches edge label <text>
 * elements by targeting groups that contain a path with class="connection".
 */

import {
  EDGE_FONT_SIZE_EXTRACT_REGEX,
  SVG_CONNECTION_PATH_REGEX,
  SVG_GROUP_REGEX,
  SVG_FONT_SIZE_REPLACE_REGEX,
} from './d2-parser/parser/regex-constants';

/**
 * Extracts connection font-size from D2 code (first matching edge rule).
 */
export function extractConnectionFontSizeFromD2Code(d2Code: string): number | null {
  const match = d2Code.match(EDGE_FONT_SIZE_EXTRACT_REGEX);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Applies connection font-size to edge labels in SVG.
 * Edge groups are identified by containing a path with class="connection".
 */
export function applyEdgeFontSizeToSvg(svg: string, connectionFontSize: number): string {
  if (!connectionFontSize || connectionFontSize < 8 || connectionFontSize > 100) {
    return svg;
  }

  const fontSizeReplacement = `${connectionFontSize}px`;

  return svg.replace(SVG_GROUP_REGEX, (fullGroup) => {
    const openTagEnd = fullGroup.indexOf('>');
    const innerContent = fullGroup.slice(openTagEnd + 1, -4);

    if (!SVG_CONNECTION_PATH_REGEX.test(innerContent)) {
      return fullGroup;
    }

    const updatedInner = innerContent.replace(
      SVG_FONT_SIZE_REPLACE_REGEX,
      `font-size: ${fontSizeReplacement}`
    );

    if (updatedInner === innerContent) return fullGroup;

    return fullGroup.slice(0, openTagEnd + 1) + updatedInner + '</g>';
  });
}
