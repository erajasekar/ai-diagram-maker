/**
 * Server-side SVG to PNG converter
 *
 * Uses a headless browser (Browserless) to render SVG to PNG, matching the
 * client-side canvas approach. The browser natively handles foreignObject,
 * fonts, CSS, and code blocks that resvg could not.
 *
 * Process:
 * 1. Inline any external <image> hrefs as base64 data URIs (browser can't fetch
 *    external URLs from inline SVG without navigation).
 * 2. Build a minimal HTML page with the SVG and white background.
 * 3. POST to Browserless /screenshot API; returns PNG binary.
 * 4. Convert to base64 and return.
 */

import { getConfig } from "@/lib/config";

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

interface SvgDimensions {
  width: number;
  height: number;
}

/**
 * Extracts width and height from SVG attributes or viewBox.
 */
function parseSvgDimensions(svg: string): SvgDimensions {
  const widthMatch = svg.match(/\bwidth=["']([\d.]+)(?:px)?["']/i);
  const heightMatch = svg.match(/\bheight=["']([\d.]+)(?:px)?["']/i);
  if (widthMatch && heightMatch) {
    return {
      width: parseFloat(widthMatch[1]),
      height: parseFloat(heightMatch[1]),
    };
  }

  const viewBoxMatch = svg.match(/\bviewBox=["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (viewBoxMatch) {
    return {
      width: parseFloat(viewBoxMatch[1]),
      height: parseFloat(viewBoxMatch[2]),
    };
  }

  return { width: 800, height: 600 };
}

/**
 * Builds a minimal HTML page that renders the SVG with white background.
 * Page dimensions are set explicitly so fullPage screenshot captures the desired size.
 */
function buildHtmlWrapper(svg: string, width: number, height: number): string {
  const svgWithNs = svg.includes('xmlns="http://www.w3.org/2000/svg"')
    ? svg
    : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${width}px; height: ${height}px; background: white; overflow: hidden; }
    .svg-container { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    .svg-container svg { width: 100%; height: 100%; object-fit: contain; display: block; }
  </style>
</head>
<body>
  <div class="svg-container">${svgWithNs}</div>
</body>
</html>`;
}

/** Target output width in pixels for readable text. Keeps font proportion ~16px on 5k diagrams. */
const TARGET_OUTPUT_WIDTH = 4000;

export interface SvgToPngOptions {
  /** Target width in pixels. SVG is scaled to this width for consistent readability. Default 4000. */
  targetWidth?: number;
}

/**
 * Converts an SVG string to a base64-encoded PNG string.
 *
 * Uses the Browserless headless browser to render the SVG natively (same approach
 * as client-side canvas), handling foreignObject, fonts, and code blocks correctly.
 *
 * Scales all diagrams to targetWidth so text is consistently readable when the PNG
 * is displayed at typical screen sizes (e.g. 1200–1920px).
 *
 * @param svg - The raw SVG markup string from the D2 compiler.
 * @param options - Optional. targetWidth: scale output to this width (default 4000).
 * @returns Base64-encoded PNG (no data URI prefix — just the raw base64 string).
 */
export async function svgToPngBase64(
  svg: string,
  options?: SvgToPngOptions
): Promise<string> {
  const BROWSERLESS_URL =
    getConfig().BROWSERLESS_URL ?? process.env.BROWSERLESS_URL;
  if (!BROWSERLESS_URL) {
    throw new Error(
      "BROWSERLESS_URL is not configured. Set BROWSERLESS_URL in your environment for server-side PNG export."
    );
  }

  const inlined = await inlineExternalImages(svg);
  const { width: svgWidth, height: svgHeight } = parseSvgDimensions(inlined);
  const targetWidth = options?.targetWidth ?? TARGET_OUTPUT_WIDTH;
  const targetHeight = Math.round((svgHeight / svgWidth) * targetWidth);

  const html = buildHtmlWrapper(inlined, targetWidth, targetHeight);

  const screenshotUrl = `${BROWSERLESS_URL.replace(/\/$/, "")}/screenshot`;

  const response = await fetch(screenshotUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      html,
      options: {
        fullPage: true,
        type: "png",
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Browserless screenshot failed (${response.status}): ${text || response.statusText}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString("base64");
}
