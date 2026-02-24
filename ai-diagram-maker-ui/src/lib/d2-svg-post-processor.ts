import type { ColorThemePalette } from '@/config/color-themes';

/**
 * Post-processes a d2-generated SVG to bake dark mode palette colors directly
 * into the CSS class declarations embedded in the SVG's <style> CDATA block.
 *
 * WHY this exists: The @terrastruct/d2 browser WASM build ignores the
 * `vars: { d2-config: { theme-overrides: { ... } } }` block injected by
 * injectThemeOverrides(). That mechanism only works in the Go CLI / Node.js
 * server build. On the client side we must rewrite the CSS after compilation.
 *
 * d2 embeds its palette as CSS classes (.fill-N7, .stroke-B1, etc.) inside a
 * <style><![CDATA[...]]></style> block. CSS class rules override SVG
 * presentation attributes (fill/stroke attrs on elements), so rewriting the
 * class declarations is sufficient for browser display AND canvas-based PNG
 * export (which applies CSS when rendering SVG data URLs).
 */
export function postProcessSvgColors(
  svg: string,
  palette: ColorThemePalette,
  colorMode: 'light' | 'dark'
): string {
  if (colorMode !== 'dark') return svg;

  const { canvasBg, textPrimary, edgeColor } = palette;

  let result = svg;

  // ── CSS class rewrites (inside <style><![CDATA[...]]></style>) ──────────────
  // N7 — canvas background
  result = result.replace(/\.fill-N7\{fill:[^}]+\}/g,                     `.fill-N7{fill:${canvasBg};}`);
  result = result.replace(/\.stroke-N7\{stroke:[^}]+\}/g,                 `.stroke-N7{stroke:${canvasBg};}`);
  result = result.replace(/\.color-N7\{color:[^}]+\}/g,                   `.color-N7{color:${canvasBg};}`);
  result = result.replace(/\.background-color-N7\{background-color:[^}]+\}/g, `.background-color-N7{background-color:${canvasBg};}`);

  // N1 — primary neutral text / title text
  result = result.replace(/\.fill-N1\{fill:[^}]+\}/g,                     `.fill-N1{fill:${textPrimary};}`);
  result = result.replace(/\.stroke-N1\{stroke:[^}]+\}/g,                 `.stroke-N1{stroke:${textPrimary};}`);
  result = result.replace(/\.color-N1\{color:[^}]+\}/g,                   `.color-N1{color:${textPrimary};}`);
  result = result.replace(/\.background-color-N1\{background-color:[^}]+\}/g, `.background-color-N1{background-color:${textPrimary};}`);

  // N2 — secondary neutral / edge label color
  result = result.replace(/\.fill-N2\{fill:[^}]+\}/g,                     `.fill-N2{fill:${edgeColor};}`);
  result = result.replace(/\.stroke-N2\{stroke:[^}]+\}/g,                 `.stroke-N2{stroke:${edgeColor};}`);
  result = result.replace(/\.color-N2\{color:[^}]+\}/g,                   `.color-N2{color:${edgeColor};}`);
  result = result.replace(/\.background-color-N2\{background-color:[^}]+\}/g, `.background-color-N2{background-color:${edgeColor};}`);

  // B1 — connection lines / arrowheads
  result = result.replace(/\.fill-B1\{fill:[^}]+\}/g,                     `.fill-B1{fill:${edgeColor};}`);
  result = result.replace(/\.stroke-B1\{stroke:[^}]+\}/g,                 `.stroke-B1{stroke:${edgeColor};}`);
  result = result.replace(/\.color-B1\{color:[^}]+\}/g,                   `.color-B1{color:${edgeColor};}`);
  result = result.replace(/\.background-color-B1\{background-color:[^}]+\}/g, `.background-color-B1{background-color:${edgeColor};}`);

  // appendix text (tooltips)
  result = result.replace(/\.appendix text\.text\{fill:[^}]+\}/g,         `.appendix text.text{fill:${textPrimary}}`);

  // .md CSS custom properties (markdown diagrams)
  result = result.replace(/--color-canvas-default:[^;]+;/g,               `--color-canvas-default:${canvasBg};`);
  result = result.replace(/--color-fg-default:[^;]+;/g,                   `--color-fg-default:${textPrimary};`);

  // light/dark code block visibility
  result = result.replace(/\.light-code\{display: block\}/g,              `.light-code{display: none}`);
  result = result.replace(/\.dark-code\{display: none\}/g,                `.dark-code{display: block}`);

  // ── Presentation attribute rewrites ─────────────────────────────────────────
  // Background <rect> — d2 always emits fill="#FFFFFF" class=" fill-N7" on it
  result = result.replace(
    /fill="[^"]+" class=" fill-N7"/g,
    `fill="${canvasBg}" class=" fill-N7"`
  );

  // Connection paths — stroke="#000E3D" fill="none" class="connection stroke-B1"
  result = result.replace(
    /stroke="[^"]+" fill="none" class="connection stroke-B1"/g,
    `stroke="${edgeColor}" fill="none" class="connection stroke-B1"`
  );

  // Arrowhead polygons — fill="#000E3D" class="connection fill-B1"
  result = result.replace(
    /fill="[^"]+" class="connection fill-B1"/g,
    `fill="${edgeColor}" class="connection fill-B1"`
  );

  // Edge label text — fill="#676C7E" class="text-italic fill-N2"
  result = result.replace(
    /fill="[^"]+" class="text-italic fill-N2"/g,
    `fill="${edgeColor}" class="text-italic fill-N2"`
  );

  return result;
}
