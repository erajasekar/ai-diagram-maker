/**
 * Server-side SVG to PNG converter
 *
 * Four-step process:
 * 1. Inline any external <image> hrefs as base64 data URIs so the renderer
 *    can display them (no network requests at render time).
 * 2. Replace <foreignObject> (HTML markdown titles) with native SVG <text>
 *    (resvg does not support foreignObject).
 * 3. Substitute D2 custom font-family names with real font names + weight/style,
 *    and load bundled fonts via resvg-js (resvg does not parse @font-face).
 * 4. Convert the preprocessed SVG to PNG via resvg-js.
 *
 * Uses @resvg/resvg-js instead of Sharp for deterministic font rendering
 * on Vercel (Sharp's librsvg relies on fontconfig, which is broken in serverless).
 */

import { replaceForeignObjectsWithSvgText } from "@/lib/export/svg-foreignobject-replacer";
import { substituteD2Fonts } from "@/lib/export/svg-font-substitution";
import { Resvg } from "@resvg/resvg-js";
import path from "path";

const FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");

/**
 * Fetches all external <image> href/xlink:href URLs found in the SVG string
 * and replaces them with inline base64 data URIs.
 *
 * URLs that fail to fetch are left unchanged so the diagram still renders,
 * just without that particular icon.
 */
async function inlineExternalImages(svg: string): Promise<string> {
  const urlRegex = /(?:href|xlink:href)="(https?:\/\/[^"]+)"/g;
  const uniqueUrls = [...new Set([...svg.matchAll(urlRegex)].map((m) => m[1]))];

  if (uniqueUrls.length === 0) return svg;

  const fetched = new Map<string, string>();

  await Promise.allSettled(
    uniqueUrls.map(async (url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const buf = Buffer.from(await res.arrayBuffer());
        const mime = res.headers.get("content-type") ?? "image/png";
        fetched.set(url, `data:${mime};base64,${buf.toString("base64")}`);
      } catch {
        // Leave the original URL in place; the icon will be missing but rendering continues.
      }
    })
  );

  if (fetched.size === 0) return svg;

  return svg.replace(
    /(href|xlink:href)="(https?:\/\/[^"]+)"/g,
    (match, attr: string, url: string) =>
      fetched.has(url) ? `${attr}="${fetched.get(url)}"` : match
  );
}

/** Target output width in pixels for readable text. Keeps font proportion ~16px on 5k diagrams. */
const TARGET_OUTPUT_WIDTH = 4000;

export interface SvgToPngOptions {
  /** Target width in pixels. SVG is scaled to this width for consistent readability. Default 2400. */
  targetWidth?: number;
}

/**
 * Converts an SVG string to a base64-encoded PNG string.
 *
 * Scales all diagrams to targetWidth so text is consistently readable when the PNG
 * is displayed at typical screen sizes (e.g. 1200–1920px). Small diagrams scale up,
 * large diagrams scale down, avoiding tiny text on wide diagrams and huge files on
 * narrow ones.
 *
 * @param svg - The raw SVG markup string from the D2 compiler.
 * @param options - Optional. targetWidth: scale output to this width (default 2400).
 * @returns Base64-encoded PNG (no data URI prefix — just the raw base64 string).
 */
export async function svgToPngBase64(
  svg: string,
  options?: SvgToPngOptions
): Promise<string> {
  const inlined = await inlineExternalImages(svg);
  const preprocessed = replaceForeignObjectsWithSvgText(inlined);
  const fontSubstituted = substituteD2Fonts(preprocessed);

  const targetWidth = options?.targetWidth ?? TARGET_OUTPUT_WIDTH;

  const baseOpts = {
    font: {
      fontFiles: [
        path.join(FONT_DIR, "SourceSans3-Regular.ttf"),
        path.join(FONT_DIR, "SourceSans3-SemiBold.ttf"),
        path.join(FONT_DIR, "SourceSans3-Bold.ttf"),
        path.join(FONT_DIR, "SourceSans3-Italic.ttf"),
        path.join(FONT_DIR, "SourceCodePro-Regular.ttf"),
      ],
      loadSystemFonts: false,
      defaultFontFamily: "Source Sans 3",
    },
    logLevel: "off" as const,
  };

  const resvg = new Resvg(fontSubstituted, baseOpts);
  const svgWidth = resvg.width;

  // Scale to target width for consistent text readability across diagram sizes
  const fitTo =
    svgWidth !== targetWidth
      ? ({ mode: "width" as const, value: targetWidth })
      : ({ mode: "original" as const });

  const resvgRender = new Resvg(fontSubstituted, {
    ...baseOpts,
    fitTo,
  });

  const rendered = resvgRender.render();
  return rendered.asPng().toString("base64");
}
