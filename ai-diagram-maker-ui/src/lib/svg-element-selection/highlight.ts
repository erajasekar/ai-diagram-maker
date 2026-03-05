/**
 * SVG diagram highlight utilities
 * Find and highlight selected shapes and edges in D2-compiled SVG
 */

import { extractIdsFromClasses, isEdgePattern } from './attrs';
import { isShapeElement, isEdgeElement } from './checks';
import {
  DIAGRAM_HIGHLIGHT_WIDTH,
  DIAGRAM_EDGE_HIGHLIGHT_WIDTH,
  DIAGRAM_EDGE_HIGHLIGHT_OPACITY,
  DIAGRAM_EDGE_HOVER_OPACITY,
  DIAGRAM_EDGE_HOVER_WIDTH,
} from '@/lib/constants/diagram-highlight';

/** Read the app's --primary CSS variable at runtime for theme-aware highlight color.
 *  The variable is already a full color value (e.g. "oklch(0.62 0.10 204)"),
 *  so we use it directly without any additional wrapping. */
function getThemePrimaryColor(): string {
  if (typeof document === 'undefined') return 'oklch(0.6215 0.1019 204.2535)';
  const val = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
  return val || 'oklch(0.6215 0.1019 204.2535)';
}

/** Build a drop-shadow filter string using the current theme primary color */
function getHighlightFilter(color: string): string {
  return `drop-shadow(0 0 0 ${DIAGRAM_HIGHLIGHT_WIDTH}px ${color}) drop-shadow(0 0 4px ${color})`;
}

const HIGHLIGHT_CLASS_SHAPE = 'diagram-shape-highlighted';
const HIGHLIGHT_CLASS_EDGE = 'diagram-edge-highlighted';
const HIGHLIGHT_CLASS_EDGE_HOVER = 'diagram-edge-hover';
const HIGHLIGHT_CLASS_DROP_TARGET = 'diagram-drop-target-highlighted';

/** Normalize selected id for comparison (strip ::label for edge matching) */
function normalizeForMatch(id: string): string {
  const i = id.indexOf('::');
  return i >= 0 ? id.slice(0, i) : id;
}

/** Check if an element's ids match the selected node id */
function matchesNodeId(ids: string[], selectedId: string): boolean {
  const clean = selectedId.indexOf('::') >= 0 ? selectedId.slice(0, selectedId.indexOf('::')) : selectedId;
  const localNode = clean.includes('.') ? clean.split('.').pop()! : clean;

  return ids.some(
    (id) =>
      id === clean ||
      id === localNode ||
      id === selectedId ||
      clean.endsWith(id) ||
      clean.endsWith('.' + id) ||
      id.endsWith('.' + localNode)
  );
}

/** Check if an element's ids match the selected edge id */
function matchesEdgeId(ids: string[], selectedId: string): boolean {
  const normSelected = normalizeForMatch(selectedId);
  return ids.some((id) => {
    if (!isEdgePattern(id)) return false;
    const normId = normalizeForMatch(id);
    return normId === normSelected || id === selectedId || normId === selectedId;
  });
}

/** Check if a DOM element (or its edge parent) matches the given edge id */
function elementMatchesEdge(el: Element, edgeId: string): boolean {
  const ids = extractIdsFromClasses(el as HTMLElement);
  if (ids.length > 0) return matchesEdgeId(ids, edgeId);
  const parent = el.parentElement;
  if (parent && parent !== (el.closest('svg') as Element | null)) {
    const parentIds = extractIdsFromClasses(parent as HTMLElement);
    if (parentIds.length > 0) return matchesEdgeId(parentIds, edgeId);
  }
  return false;
}

/** Find the outermost shape/group element for the selected node */
export function findMatchingShapeElements(
  wrapper: HTMLElement,
  selectedId: string
): Element[] {
  if (isEdgePattern(selectedId)) return [];

  const candidates: Element[] = [];
  const all = wrapper.querySelectorAll('*');

  for (const el of Array.from(all)) {
    if (el.closest('defs, mask, pattern, symbol, marker, clipPath')) continue;

    const ids = extractIdsFromClasses(el as HTMLElement);
    if (ids.length === 0) continue;
    if (ids.some((id) => isEdgePattern(id))) continue;

    if (matchesNodeId(ids, selectedId)) {
      const tag = (el as Element).tagName?.toLowerCase();
      if (tag === 'g' || isShapeElement(el as HTMLElement) || tag === 'image') {
        candidates.push(el as Element);
      }
    }
  }

  // Keep only outermost: drop element if any of its ancestors is also in candidates
  let result = candidates.filter((el) => {
    let p = el.parentElement;
    while (p && p !== wrapper) {
      if (candidates.includes(p)) return false;
      p = p.parentElement;
    }
    return true;
  });

  if (result.length > 0) return result;

  return [];
}

/** Find node container by starting from a matching icon (fallback when class-based search finds nothing) */
export function findShapeFromIcon(
  wrapper: HTMLElement,
  selectedId: string,
  getNodeIdFromSvgElement: (el: SVGElement) => string | null
): Element | null {
  if (isEdgePattern(selectedId)) return null;

  const clean = selectedId.indexOf('::') >= 0 ? selectedId.slice(0, selectedId.indexOf('::')) : selectedId;
  const localNode = clean.includes('.') ? clean.split('.').pop()! : clean;
  const isMatching = (nodeId: string | null) =>
    !!nodeId &&
    (nodeId === clean ||
      nodeId === localNode ||
      clean.endsWith(nodeId) ||
      clean.endsWith('.' + nodeId) ||
      nodeId.endsWith('.' + localNode));

  const images = wrapper.querySelectorAll('image');
  let groupWithShape: Element | null = null;

  for (const img of images) {
    if (img.closest('defs, mask, pattern, symbol, marker, clipPath')) continue;
    const nodeId = getNodeIdFromSvgElement(img as SVGElement);
    if (!isMatching(nodeId)) continue;

    let el: Element | null = img.parentElement;
    let lastG: Element | null = null;
    while (el && el !== wrapper) {
      const tag = el.tagName?.toLowerCase();
      if (tag === 'g') {
        lastG = el;
        const hasShape = el.querySelector('rect, path, polygon, ellipse, circle');
        if (hasShape) {
          groupWithShape = el;
          break;
        }
      }
      el = el.parentElement;
    }
    if (groupWithShape) break;
    if (lastG) {
      groupWithShape = lastG;
      break;
    }
  }

  return groupWithShape;
}

/** Find all edge elements that represent the selected connection */
export function findMatchingEdgeElements(
  wrapper: HTMLElement,
  selectedId: string
): Element[] {
  if (!isEdgePattern(selectedId)) return [];

  const results: Element[] = [];
  const all = wrapper.querySelectorAll('*');

  for (const el of Array.from(all)) {
    if (el.closest('defs, mask, pattern, symbol, marker, clipPath')) continue;

    const ids = extractIdsFromClasses(el as HTMLElement);
    if (ids.length === 0) continue;

    if (!matchesEdgeId(ids, selectedId)) continue;

    if (isEdgeElement(el as HTMLElement)) {
      results.push(el as Element);
    } else {
      const tag = (el as Element).tagName?.toLowerCase();
      if (tag === 'g') {
        for (const child of Array.from(el.children)) {
          if (isEdgeElement(child as HTMLElement)) results.push(child);
        }
      }
    }
  }

  return results;
}

/** Return only edge elements that match edgeId and do not also match excludeEdgeId (used so hover doesn't apply to the selected edge when it shares a group with the hovered edge) */
export function findMatchingEdgeElementsExcluding(
  wrapper: HTMLElement,
  edgeId: string,
  excludeEdgeId: string | null
): Element[] {
  const elements = findMatchingEdgeElements(wrapper, edgeId);
  if (!excludeEdgeId || !isEdgePattern(excludeEdgeId)) return elements;
  return elements.filter((el) => !elementMatchesEdge(el, excludeEdgeId));
}

/** Remove all diagram highlights (shape, edge, hover, and drop-target) */
export function clearDiagramHighlights(wrapper: HTMLElement): void {
  // Remove injected highlighter-pen clone elements for edges (selection and hover)
  wrapper.querySelectorAll('[data-diagram-highlight-clone]').forEach((el) => el.remove());
  wrapper.querySelectorAll('[data-diagram-hover-clone]').forEach((el) => el.remove());

  const selectors = [`.${HIGHLIGHT_CLASS_SHAPE}`, `.${HIGHLIGHT_CLASS_EDGE}`, `.${HIGHLIGHT_CLASS_EDGE_HOVER}`, '.icon-highlighted', `.${HIGHLIGHT_CLASS_DROP_TARGET}`];
  for (const sel of selectors) {
    wrapper.querySelectorAll(sel).forEach((el) => {
      el.classList.remove(HIGHLIGHT_CLASS_SHAPE, HIGHLIGHT_CLASS_EDGE, HIGHLIGHT_CLASS_EDGE_HOVER, 'icon-highlighted', HIGHLIGHT_CLASS_DROP_TARGET);
      const style = (el as HTMLElement).style;
      style.outline = '';
      style.outlineOffset = '';
      style.filter = '';
      style.stroke = '';
      style.strokeWidth = '';
      style.overflow = '';
      style.pointerEvents = '';
      const parent = el.parentElement;
      if (parent?.tagName.toLowerCase() === 'g') {
        (parent as HTMLElement).style.filter = '';
      }
    });
  }
}

/** Remove only the connection drop-target highlight (used when drag ends or target changes) */
export function clearDropTargetHighlight(wrapper: HTMLElement): void {
  wrapper.querySelectorAll(`.${HIGHLIGHT_CLASS_DROP_TARGET}`).forEach((el) => {
    el.classList.remove(HIGHLIGHT_CLASS_DROP_TARGET);
    const style = (el as HTMLElement).style;
    style.outline = '';
    style.outlineOffset = '';
    style.filter = '';
    style.stroke = '';
    style.strokeWidth = '';
    const parent = el.parentElement;
    if (parent?.tagName.toLowerCase() === 'g') {
      (parent as HTMLElement).style.filter = '';
    }
  });
}

/** Read --ring CSS variable for drop-target highlight (distinct from selection --primary) */
function getDropTargetColor(): string {
  if (typeof document === 'undefined') return 'oklch(0.49 0.12 260)';
  const val = getComputedStyle(document.documentElement).getPropertyValue('--ring').trim();
  return val || 'oklch(0.49 0.12 260)';
}

/** Apply drop-target highlight (e.g. when dragging a connection over a node — Mermaid-style) */
export function applyDropTargetHighlight(el: Element): void {
  const html = el as HTMLElement;
  const tag = (el as Element).tagName?.toLowerCase();
  html.classList.add(HIGHLIGHT_CLASS_DROP_TARGET);

  const color = getDropTargetColor();
  html.style.filter = getHighlightFilter(color);
  html.style.outline = `${DIAGRAM_HIGHLIGHT_WIDTH}px dashed ${color}`;
  html.style.outlineOffset = `${DIAGRAM_HIGHLIGHT_WIDTH}px`;

  if (tag === 'g') {
    html.style.overflow = 'visible';
    const shape = el.querySelector(SHAPE_SELECTOR) as SVGElement | null;
    if (shape) {
      shape.classList.add(HIGHLIGHT_CLASS_DROP_TARGET);
      shape.style.stroke = color;
      shape.style.strokeWidth = String(DIAGRAM_HIGHLIGHT_WIDTH);
    }
  }
}

const SHAPE_SELECTOR = 'rect, path, polygon, ellipse, circle';

/** Apply shape highlight (filter + outline; for groups, also stroke the main shape) */
export function applyShapeHighlight(el: Element): void {
  const html = el as HTMLElement;
  const tag = (el as Element).tagName?.toLowerCase();
  html.classList.add(HIGHLIGHT_CLASS_SHAPE);

  const color = getThemePrimaryColor();
  html.style.filter = getHighlightFilter(color);
  html.style.outline = `${DIAGRAM_HIGHLIGHT_WIDTH}px solid ${color}`;
  html.style.outlineOffset = `${DIAGRAM_HIGHLIGHT_WIDTH}px`;

  if (tag === 'g') {
    html.style.overflow = 'visible';
    const shape = el.querySelector(SHAPE_SELECTOR) as SVGElement | null;
    if (shape) {
      shape.classList.add(HIGHLIGHT_CLASS_SHAPE);
      shape.style.stroke = color;
      shape.style.strokeWidth = String(DIAGRAM_HIGHLIGHT_WIDTH);
    }
  }
}

const EDGE_PATH_TAGS = new Set(['path', 'line', 'polyline']);

/** Apply edge highlight — "highlighter pen" effect: inject a wide semi-transparent band behind each path */
export function applyEdgeHighlight(el: Element): void {
  const html = el as HTMLElement;
  html.classList.add(HIGHLIGHT_CLASS_EDGE);

  const color = getThemePrimaryColor();

  // Collect the actual stroke elements (path/line/polyline) within this edge element
  const strokeEls: Element[] = [];
  if (EDGE_PATH_TAGS.has(el.tagName.toLowerCase())) {
    strokeEls.push(el);
  } else {
    // For a <g> edge group, find direct and nested stroke elements
    el.querySelectorAll('path, line, polyline').forEach((child) => {
      // Skip arrowhead markers inside <defs>/<marker>
      if (!child.closest('defs, marker, symbol, clipPath')) {
        strokeEls.push(child);
      }
    });
  }

  for (const strokeEl of strokeEls) {
    const clone = strokeEl.cloneNode(false) as SVGElement;

    // Remove any id to avoid duplicate-id issues
    clone.removeAttribute('id');

    // Highlighter pen style: wide, semi-transparent, rounded cap, no fill
    clone.style.stroke = color;
    clone.style.strokeWidth = String(DIAGRAM_EDGE_HIGHLIGHT_WIDTH);
    clone.style.strokeOpacity = String(DIAGRAM_EDGE_HIGHLIGHT_OPACITY);
    clone.style.strokeLinecap = 'round';
    clone.style.fill = 'none';
    clone.style.pointerEvents = 'none';
    clone.setAttribute('data-diagram-highlight-clone', 'true');

    // Insert behind the original so the actual line/arrowhead remains on top
    strokeEl.parentElement?.insertBefore(clone, strokeEl);
  }
}

/** Apply icon highlight (same style as shape, for nodes with icons) */
export function applyIconHighlight(el: Element): void {
  const html = el as HTMLElement;
  html.classList.add('icon-highlighted');

  const color = getThemePrimaryColor();
  const filter = getHighlightFilter(color);

  html.style.filter = filter;
  html.style.outline = `${DIAGRAM_HIGHLIGHT_WIDTH}px solid ${color}`;
  html.style.outlineOffset = `${DIAGRAM_HIGHLIGHT_WIDTH}px`;

  const parent = el.parentElement;
  if (parent?.tagName.toLowerCase() === 'g') {
    (parent as HTMLElement).style.filter = filter;
  }
}

/** Apply edge hover highlight (softer than selection — for preview on hover, connections only) */
export function applyEdgeHoverHighlight(el: Element): void {
  const html = el as HTMLElement;
  html.classList.add(HIGHLIGHT_CLASS_EDGE_HOVER);

  const color = getThemePrimaryColor();

  const strokeEls: Element[] = [];
  if (EDGE_PATH_TAGS.has(el.tagName.toLowerCase())) {
    strokeEls.push(el);
  } else {
    el.querySelectorAll('path, line, polyline').forEach((child) => {
      if (!child.closest('defs, marker, symbol, clipPath')) {
        strokeEls.push(child);
      }
    });
  }

  for (const strokeEl of strokeEls) {
    const clone = strokeEl.cloneNode(false) as SVGElement;
    clone.removeAttribute('id');
    clone.style.stroke = color;
    clone.style.strokeWidth = String(DIAGRAM_EDGE_HOVER_WIDTH);
    clone.style.strokeOpacity = String(DIAGRAM_EDGE_HOVER_OPACITY);
    clone.style.strokeLinecap = 'round';
    clone.style.fill = 'none';
    clone.style.pointerEvents = 'none';
    clone.setAttribute('data-diagram-hover-clone', 'true');
    strokeEl.parentElement?.insertBefore(clone, strokeEl);
  }
}
