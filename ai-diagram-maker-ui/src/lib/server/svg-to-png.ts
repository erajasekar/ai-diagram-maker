/**
 * Server-side SVG to PNG converter
 *
 * Three-step process:
 * 1. Inline any external <image> hrefs as base64 data URIs so sharp/librsvg
 *    does not silently drop icons (sharp never makes network requests).
 * 2. Replace <foreignObject> (HTML markdown titles) with native SVG <text> so
 *    librsvg can render them (librsvg does not support foreignObject).
 * 3. Convert the preprocessed SVG to PNG via sharp.
 *
 * Fonts are not a concern here because @terrastruct/d2 embeds Source Sans Pro
 * as base64 WOFF data URIs inside the SVG <style> block, which librsvg supports.
 */

import { replaceForeignObjectsWithSvgText } from "@/lib/export/svg-foreignobject-replacer";
import sharp from "sharp";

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

/**
 * Converts an SVG string to a base64-encoded PNG string.
 *
 * @param svg - The raw SVG markup string from the D2 compiler.
 * @returns Base64-encoded PNG (no data URI prefix — just the raw base64 string).
 */
export async function svgToPngBase64(svg: string): Promise<string> {
  const inlined = await inlineExternalImages(svg);
  const preprocessed = replaceForeignObjectsWithSvgText(inlined);
  const buffer = await sharp(Buffer.from(preprocessed)).png().toBuffer();
  return buffer.toString("base64");
}
