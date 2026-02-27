/**
 * SVG diagram highlight utilities
 * Find and highlight selected shapes and edges in D2-compiled SVG
 */

import { extractIdsFromClasses, isEdgePattern } from './attrs';
import { isShapeElement, isEdgeElement } from './checks';
import {
  DIAGRAM_HIGHLIGHT_COLOR,
  DIAGRAM_HIGHLIGHT_WIDTH,
  DIAGRAM_HIGHLIGHT_FILTER,
  DIAGRAM_EDGE_HIGHLIGHT_WIDTH,
} from '@/lib/constants/diagram-highlight';

const HIGHLIGHT_CLASS_SHAPE = 'diagram-shape-highlighted';
const HIGHLIGHT_CLASS_EDGE = 'diagram-edge-highlighted';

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

/** Remove all diagram highlights (shape and edge) */
export function clearDiagramHighlights(wrapper: HTMLElement): void {
  const selectors = [`.${HIGHLIGHT_CLASS_SHAPE}`, `.${HIGHLIGHT_CLASS_EDGE}`, '.icon-highlighted'];
  for (const sel of selectors) {
    wrapper.querySelectorAll(sel).forEach((el) => {
      el.classList.remove(HIGHLIGHT_CLASS_SHAPE, HIGHLIGHT_CLASS_EDGE, 'icon-highlighted');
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

const SHAPE_SELECTOR = 'rect, path, polygon, ellipse, circle';

/** Apply shape highlight (filter + outline; for groups, also stroke the main shape) */
export function applyShapeHighlight(el: Element): void {
  const html = el as HTMLElement;
  const tag = (el as Element).tagName?.toLowerCase();
  html.classList.add(HIGHLIGHT_CLASS_SHAPE);

  html.style.filter = DIAGRAM_HIGHLIGHT_FILTER;
  html.style.outline = `${DIAGRAM_HIGHLIGHT_WIDTH}px solid ${DIAGRAM_HIGHLIGHT_COLOR}`;
  html.style.outlineOffset = `${DIAGRAM_HIGHLIGHT_WIDTH}px`;

  if (tag === 'g') {
    html.style.overflow = 'visible';
    const shape = el.querySelector(SHAPE_SELECTOR) as SVGElement | null;
    if (shape) {
      shape.classList.add(HIGHLIGHT_CLASS_SHAPE);
      shape.style.stroke = DIAGRAM_HIGHLIGHT_COLOR;
      shape.style.strokeWidth = String(DIAGRAM_HIGHLIGHT_WIDTH);
    }
  }
}

/** Apply edge highlight (stroke color, thin width) */
export function applyEdgeHighlight(el: Element): void {
  const html = el as HTMLElement;
  html.classList.add(HIGHLIGHT_CLASS_EDGE);
  html.style.stroke = DIAGRAM_HIGHLIGHT_COLOR;
  html.style.strokeWidth = String(DIAGRAM_EDGE_HIGHLIGHT_WIDTH);
}

/** Apply icon highlight (same style as shape, for nodes with icons) */
export function applyIconHighlight(el: Element): void {
  const html = el as HTMLElement;
  html.classList.add('icon-highlighted');
  html.style.filter = DIAGRAM_HIGHLIGHT_FILTER;
  html.style.outline = `${DIAGRAM_HIGHLIGHT_WIDTH}px solid ${DIAGRAM_HIGHLIGHT_COLOR}`;
  html.style.outlineOffset = `${DIAGRAM_HIGHLIGHT_WIDTH}px`;

  const parent = el.parentElement;
  if (parent?.tagName.toLowerCase() === 'g') {
    (parent as HTMLElement).style.filter = DIAGRAM_HIGHLIGHT_FILTER;
  }
}
