import { parseD2Direction } from '@/lib/d2-direction-utils';
import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { extractTitleFromD2Code } from '@/lib/d2-parser';
import { parseEdge, parseNode } from '@/lib/d2-parser/parser';
import { FIELD_PATTERN_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { getDirectChildNodeIds, getTopLevelNodeIds } from '@/lib/diagram-edit-utils';
import { containsArrow, extractEdgeLabel, extractEdgePart, findBlockRange, findNodeRange } from '@/lib/d2-document/line-scanner';
import type { D2ConnectionType } from '@/lib/d2-parser/constants';

type MermaidFlowDirection = 'LR' | 'RL' | 'TD' | 'BT';

type IRNodeShape =
  | 'rectangle'
  | 'person'
  | 'cylinder'
  | 'circle'
  | 'diamond'
  | 'hexagon'
  | 'parallelogram';

type IRDirection = '->' | '<-' | '<->' | '--';

interface IRNode {
  id: string; // Mermaid node id
  fullId: string; // D2 full id (for nesting)
  label: string;
  shape: IRNodeShape;
  parent: string | null; // Mermaid container id (node id), null for roots
  depth: number;
  isContainer: boolean;
  style?: { fill?: string; stroke?: string; fontColor?: string };
}

interface IREdge {
  from: string; // Mermaid node id (flowchart)
  to: string; // Mermaid node id (flowchart)
  fromFull: string; // D2 source / target (e.g. users.id)
  toFull: string;
  label: string | null;
  direction: IRDirection;
}

interface IRContainer {
  id: string; // Mermaid container id
  fullId: string; // D2 full id
  label: string;
  parent: string | null; // Mermaid container id
  depth: number;
  children: string[]; // Mermaid node ids (direct children)
}

interface D2ToMermaidResult {
  mermaid: string;
  warnings: string[];
}

const SUPPORTED_SHAPES: Partial<Record<string, IRNodeShape>> = {
  rectangle: 'rectangle',
  square: 'rectangle',
  person: 'person',
  cylinder: 'cylinder',
  circle: 'circle',
  diamond: 'diamond',
  hexagon: 'hexagon',
  parallelogram: 'parallelogram',
  sql_table: 'cylinder',
};

function mapToMermaidDirection(d2Direction: ReturnType<typeof parseD2Direction>): MermaidFlowDirection {
  switch (d2Direction) {
    case 'right':
      return 'LR';
    case 'left':
      return 'RL';
    case 'up':
      return 'BT';
    case 'down':
    default:
      return 'TD';
  }
}

function leafId(fullId: string): string {
  return fullId.includes('.') ? fullId.split('.').pop() ?? fullId : fullId;
}

/** Fallback when a full id cannot be mapped (should not happen). */
function hashedMermaidIdFallback(raw: string): string {
  const base = raw.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_') || 'node';
  let hash = 5381;
  for (const c of raw) hash = (hash * 33) ^ c.charCodeAt(0);
  return `${base}_${(hash >>> 0).toString(16)}`;
}

const MERMAID_FLOWCHART_RESERVED_ID = new Set([
  'graph',
  'end',
  'subgraph',
  'flowchart',
  'direction',
  'classdef',
  'class',
  'style',
  'link',
  'click',
  'callback',
  'default',
  'none',
  'lr',
  'rl',
  'tb',
  'bt',
]);

function sanitizeMermaidSegment(raw: string): string {
  let s = raw.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  if (!s) s = 'node';
  if (/^\d/.test(s)) s = `_${s}`;
  return s;
}

/** Path-style id: `web_server.url_service` → `web_server_url_service`. */
function pathStyleMermaidId(fullId: string): string {
  let s = fullId
    .replace(/\./g, '_')
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (!s) s = 'node';
  if (/^\d/.test(s)) s = `_${s}`;
  if (MERMAID_FLOWCHART_RESERVED_ID.has(s.toLowerCase())) s = `${s}_n`;
  return s;
}

/**
 * Short ids when leaf is unique (`url_service`), path when not (`web_server_url_service`).
 * A single root-level `sql_table` uses `DB`. Simple lowercase roots become PascalCase (`browser` → `Browser`).
 */
function buildReadableMermaidIdMap(fullIds: string[], sqlTableSingletonFullId: string | null): Map<string, string> {
  const map = new Map<string, string>();
  const used = new Set<string>();

  const leafKey = (fullId: string) => sanitizeMermaidSegment(leafId(fullId));

  const byLeaf = new Map<string, string[]>();
  for (const fid of fullIds) {
    const L = leafKey(fid);
    const arr = byLeaf.get(L) ?? [];
    arr.push(fid);
    byLeaf.set(L, arr);
  }

  const reserve = (fullId: string, preferred: string) => {
    let c = preferred;
    if (MERMAID_FLOWCHART_RESERVED_ID.has(c.toLowerCase())) c = `${c}_n`;
    let h = 5381;
    for (const ch of fullId) h = (h * 33) ^ ch.charCodeAt(0);
    let n = 0;
    let tryId = c;
    while (used.has(tryId) && n < 256) {
      n++;
      tryId = `${c}_${((h + n * 7919) >>> 0).toString(16)}`;
    }
    used.add(tryId);
    map.set(fullId, tryId);
  };

  if (sqlTableSingletonFullId && fullIds.includes(sqlTableSingletonFullId)) {
    reserve(sqlTableSingletonFullId, 'DB');
  }

  const sorted = [...fullIds].sort();
  for (const fid of sorted) {
    if (map.has(fid)) continue;
    const bucket = byLeaf.get(leafKey(fid)) ?? [];
    let preferred =
      bucket.length === 1 ? leafKey(fid) : pathStyleMermaidId(fid);
    // PascalCase long single-word roots (e.g. browser → Browser); keep short ids like `web` as-is.
    if (!fid.includes('.') && /^[a-z]+$/.test(preferred) && preferred.length >= 6) {
      preferred = preferred.charAt(0).toUpperCase() + preferred.slice(1);
    }
    reserve(fid, preferred);
  }

  return map;
}

function stripOuterQuotes(s: string): string {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
}

function parseHexColorToRgb(color: string): { r: number; g: number; b: number } | null {
  const c = stripOuterQuotes(color).trim();
  if (!c.startsWith('#')) return null;
  const hex = c.slice(1);
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    if ([r, g, b].some((v) => Number.isNaN(v))) return null;
    return { r, g, b };
  }
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if ([r, g, b].some((v) => Number.isNaN(v))) return null;
    return { r, g, b };
  }
  return null;
}

function pickReadableTextColor(backgroundFill: string): string | null {
  const rgb = parseHexColorToRgb(backgroundFill);
  if (!rgb) return null;

  const srgbToLinear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };

  const R = srgbToLinear(rgb.r);
  const G = srgbToLinear(rgb.g);
  const B = srgbToLinear(rgb.b);
  const luminance = 0.2126 * R + 0.7152 * G + 0.0722 * B;

  // Choose whichever yields higher contrast ratio.
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  return contrastWithWhite >= contrastWithBlack ? '#ffffff' : '#000000';
}

function normalizeLabel(s: string): string {
  return stripOuterQuotes(s).replace(/\r?\n/g, '\\n');
}

/** Escape for text inside Mermaid `"..."`. Do not double `\`; `\n` from normalizeLabel must stay a single backslash for line breaks. */
function escapeLabelForMermaid(label: string): string {
  return normalizeLabel(label).replace(/"/g, '\\"');
}

/** Flowchart edge labels: single line (matches common Mermaid style); node labels may still use `\\n`. */
function escapeEdgeLabelForMermaid(label: string): string {
  return stripOuterQuotes(label)
    .replace(/\\n/g, ' ')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/"/g, '\\"');
}

/** Flowchart container (subgraph) labels: single line for readability/layout stability. */
function escapeContainerLabelForMermaid(label: string): string {
  return stripOuterQuotes(label)
    .replace(/\\n/g, ' ')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/"/g, '\\"');
}

function mapD2ShapeToIR(shape: string | undefined): IRNodeShape {
  if (!shape) return 'rectangle';
  const normalized = shape.trim();
  return SUPPORTED_SHAPES[normalized] ?? 'rectangle';
}

function normalizeEdgeDirection(connectionType: D2ConnectionType): IRDirection {
  if (connectionType === '->' || connectionType === '<-' || connectionType === '<->' || connectionType === '--') {
    return connectionType as IRDirection;
  }
  return '->';
}

function escapeTitleForComment(title: string): string {
  return title.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

function emitNodeLine(node: IRNode): string | null {
  const id = node.id;
  const label = escapeLabelForMermaid(node.label);

  switch (node.shape) {
    case 'person':
      // Mermaid flowcharts don't have a true "person" shape; emit rectangle for predictable layouts.
      return `${id}["${label}"]`;
    case 'cylinder':
      return `${id}[("${label}")]`;
    case 'circle':
      return `${id}(("${label}"))`;
    case 'diamond':
      return `${id}{"${label}"}`;
    case 'hexagon':
      return `${id}{{"${label}"}}`;
    case 'parallelogram':
      return `${id}[/"${label}"/]`;
    case 'rectangle':
    default:
      return `${id}["${label}"]`;
  }
}

function mermaidEdgeOp(direction: IRDirection): string {
  switch (direction) {
    case '->':
      return '-->';
    case '<-':
      return '<--';
    case '<->':
      return '<-->';
    case '--':
    default:
      return '---';
  }
}

function resolvePossiblyRelativeId(rawId: string, scopeFullId: string | null, knownFullIds: Set<string>): string {
  const id = rawId.trim();
  if (!id) return id;
  if (id.includes('.')) return id;
  if (!scopeFullId) return id;
  if (knownFullIds.has(id)) return id;

  const scopeParts = scopeFullId.split('.').filter(Boolean);
  for (let n = scopeParts.length; n >= 1; n--) {
    const prefix = scopeParts.slice(0, n).join('.');
    const candidate = `${prefix}.${id}`;
    if (knownFullIds.has(candidate)) return candidate;
  }
  return id;
}

function scanD2EdgesScoped(
  d2Code: string,
  diagramType: string | undefined,
  opts: {
    knownFullIds: Set<string>;
    // Returns the innermost container scope for a given line, or null for root scope.
    scopeForLine: (lineIndex: number) => string | null;
  }
): {
  edges: Pick<IREdge, 'fromFull' | 'toFull' | 'label' | 'direction'>[];
  warnings: string[];
} {
  const lines = d2Code.split('\n');
  const edges: Pick<IREdge, 'fromFull' | 'toFull' | 'label' | 'direction'>[] = [];
  const warnings: string[] = [];

  let insideMarkdown = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i]?.trim() ?? '';

    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

    if (trimmed.includes('|md') || trimmed === '|') {
      insideMarkdown = !insideMarkdown;
      continue;
    }
    if (insideMarkdown) continue;

    if (!containsArrow(trimmed)) continue;
    if (trimmed.startsWith('style.') || trimmed.startsWith('shape:') || trimmed.startsWith('label:')) continue;

    const blockRange = findBlockRange(lines, i);
    const elementLines = lines.slice(blockRange.startLine, blockRange.endLine + 1);
    const elementCode = elementLines.join('\n');
    const parsed = parseEdge(elementCode, 0, elementLines.length - 1, '', diagramType);
    if (!parsed || parsed.type !== 'edge') {
      i = blockRange.endLine;
      continue;
    }

    if (!('source' in parsed.data) || !('target' in parsed.data) || !('connectionType' in parsed.data)) {
      i = blockRange.endLine;
      continue;
    }

    const scope = opts.scopeForLine(i);
    const fromFull = resolvePossiblyRelativeId(parsed.data.source, scope, opts.knownFullIds);
    const toFull = resolvePossiblyRelativeId(parsed.data.target, scope, opts.knownFullIds);

    const label = parsed.data.label ? stripOuterQuotes(parsed.data.label) : null;
    edges.push({
      fromFull,
      toFull,
      label,
      direction: normalizeEdgeDirection(parsed.data.connectionType),
    });

    i = blockRange.endLine;
  }

  if (edges.length === 0) warnings.push('No edges parsed from D2 input.');
  return { edges, warnings };
}

function parseD2Graph(d2Code: string): {
  direction: MermaidFlowDirection;
  title: string | null;
  nodes: IRNode[];
  containers: IRContainer[];
  edges: IREdge[];
  sqlTableRootFullIds: string[];
  classRootFullIds: string[];
  topLevelDiagramIds: string[];
  warnings: string[];
} {
  const warnings: string[] = [];

  const diagramType = getDiagramType(d2Code);
  const direction = mapToMermaidDirection(parseD2Direction(d2Code));
  const title = extractErdTitleComment(d2Code) ?? extractTitleFromD2Code(d2Code);

  const nodeTree = new Map<
    string,
    {
      fullId: string;
      label: string;
      shape: string;
      parentFullId: string | null;
      depth: number;
      isContainer: boolean;
      style: { fill?: string; stroke?: string; fontColor?: string };
    }
  >();
  const containersFull = new Set<string>();
  const childrenOfFull = new Map<string, string[]>();

  const lines = d2Code.split('\n');

  const parseNodeMeta = (fullId: string, parentFullId: string | null, depth: number) => {
    const rawChildren = getDirectChildNodeIds(d2Code, fullId);
    childrenOfFull.set(fullId, rawChildren);

    const fallbackLeaf = leafId(fullId);
    let label = fallbackLeaf;
    let shape = 'rectangle';
    let style: { fill?: string; stroke?: string; fontColor?: string } = {};

    const range = findNodeRange(lines, fullId);
    if (range) {
      const elementLines = lines.slice(range.startLine, range.endLine + 1);
      const elementCode = elementLines.join('\n');
      const parsed = parseNode(elementCode, 0, elementLines.length - 1, fullId, diagramType);
      if (parsed && parsed.type === 'node') {
        if ('name' in parsed.data || 'source' in parsed.data || 'content' in parsed.data) {
          // Defensive narrowing: D2Element.data is a union without type correlation.
        } else {
          const node = parsed.data;
          label = node.markdownContent ?? node.label ?? fallbackLeaf;
          shape = node.shape ?? 'rectangle';
          if (node.style?.fill || node.style?.stroke || node.style?.['font-color']) {
            style = {
              fill: typeof node.style.fill === 'string' ? node.style.fill : undefined,
              stroke: typeof node.style.stroke === 'string' ? node.style.stroke : undefined,
              fontColor: typeof node.style['font-color'] === 'string' ? node.style['font-color'] : undefined,
            };
          }
        }
      }
    }

    const isSqlTable = shape === 'sql_table';
    const childrenForWalk = isSqlTable ? [] : rawChildren;
    const isContainer = !isSqlTable && rawChildren.length > 0;
    if (isContainer) containersFull.add(fullId);

    if (isSqlTable && rawChildren.length > 0) {
      const colNames = rawChildren.map((c) => leafId(c));
      label = `${fallbackLeaf} DB\n${colNames.join(' · ')}`;
    }

    nodeTree.set(fullId, { fullId, label, shape, parentFullId, depth, isContainer, style });
    return { childrenForWalk };
  };

  const visited = new Set<string>();
  const walk = (fullId: string, parentFullId: string | null, depth: number) => {
    if (visited.has(fullId)) return;
    visited.add(fullId);
    const { childrenForWalk } = parseNodeMeta(fullId, parentFullId, depth);
    for (const childFull of childrenForWalk) walk(childFull, fullId, depth + 1);
  };

  const TOP_LEVEL_EXCLUDE = new Set(['title', 'direction']);
  const sqlTableRootFullIds: string[] = [];
  const classRootFullIds: string[] = [];
  const topLevelDiagramIds: string[] = [];
  for (const { id } of getTopLevelNodeIds(d2Code)) {
    if (TOP_LEVEL_EXCLUDE.has(id)) continue;
    topLevelDiagramIds.push(id);
    walk(id, null, 0);
  }
  for (const { id } of getTopLevelNodeIds(d2Code)) {
    if (TOP_LEVEL_EXCLUDE.has(id)) continue;
    const meta = nodeTree.get(id);
    if (meta?.shape === 'sql_table') sqlTableRootFullIds.push(id);
    if (meta?.shape === 'class') classRootFullIds.push(id);
  }

  const knownFullIds = new Set<string>([...nodeTree.keys()]);

  // Pre-compute container ranges so we can resolve edges written with relative ids inside a container block.
  const containerRanges: { fullId: string; startLine: number; endLine: number; depth: number }[] = [];
  for (const containerFullId of containersFull) {
    const range = findNodeRange(lines, containerFullId);
    const meta = nodeTree.get(containerFullId);
    if (!range || !meta) continue;
    containerRanges.push({
      fullId: containerFullId,
      startLine: range.startLine,
      endLine: range.endLine,
      depth: meta.depth,
    });
  }
  // Prefer deepest (most nested) container; tie-break with smallest span.
  containerRanges.sort((a, b) => {
    if (a.depth !== b.depth) return b.depth - a.depth;
    const spanA = a.endLine - a.startLine;
    const spanB = b.endLine - b.startLine;
    return spanA - spanB;
  });

  const scopeForLine = (lineIndex: number): string | null => {
    for (const r of containerRanges) {
      if (lineIndex >= r.startLine && lineIndex <= r.endLine) return r.fullId;
    }
    return null;
  };

  const { edges: scannedEdges, warnings: edgeWarnings } = scanD2EdgesScoped(d2Code, diagramType, {
    knownFullIds,
    scopeForLine,
  });
  warnings.push(...edgeWarnings);

  const allFullIds = new Set<string>([...nodeTree.keys()]);
  for (const e of scannedEdges) {
    allFullIds.add(e.fromFull);
    allFullIds.add(e.toFull);
  }
  const sqlSingleton =
    sqlTableRootFullIds.length === 1 ? sqlTableRootFullIds[0]! : null;
  const mermaidIdByFullId = buildReadableMermaidIdMap([...allFullIds], sqlSingleton);
  const idForNode = (fullId: string) => mermaidIdByFullId.get(fullId) ?? hashedMermaidIdFallback(fullId);

  const edges: IREdge[] = scannedEdges.map((e) => ({
    from: idForNode(e.fromFull),
    to: idForNode(e.toFull),
    fromFull: e.fromFull,
    toFull: e.toFull,
    label: e.label,
    direction: e.direction,
  }));

  // Build IR nodes (include containers too; we can choose whether to emit their shape lines).
  const nodes: IRNode[] = [];
  for (const [fullId, meta] of nodeTree.entries()) {
    const nodeId = idForNode(fullId);
    const parentNodeId = meta.parentFullId ? idForNode(meta.parentFullId) : null;
    nodes.push({
      id: nodeId,
      fullId,
      label: meta.label,
      shape: mapD2ShapeToIR(meta.shape),
      parent: parentNodeId,
      depth: meta.depth,
      isContainer: meta.isContainer,
      style: meta.style,
    });
  }

  // Placeholder nodes for edge endpoints missing from our tree.
  for (const edge of edges) {
    // We only have mermaid ids in edges, but full ids are needed to position under containers.
    // When missing, we place them at root level as placeholders.
    const fromExists = nodes.some((n) => n.id === edge.from);
    const toExists = nodes.some((n) => n.id === edge.to);
    if (!fromExists) {
      nodes.push({
        id: edge.from,
        fullId: '',
        label: 'Node',
        shape: 'rectangle',
        parent: null,
        depth: 0,
        isContainer: false,
        style: undefined,
      });
      warnings.push('Edge endpoint missing from node tree (from). Using placeholder.');
    }
    if (!toExists) {
      nodes.push({
        id: edge.to,
        fullId: '',
        label: 'Node',
        shape: 'rectangle',
        parent: null,
        isContainer: false,
        depth: 0,
        style: undefined,
      });
      warnings.push('Edge endpoint missing from node tree (to). Using placeholder.');
    }
  }

  const containers: IRContainer[] = [];
  const isContainerFull = (fullId: string) => containersFull.has(fullId);

  const containerIdForFull = (fullId: string) => idForNode(fullId);
  // Build container IR with direct children ids.
  for (const containerFullId of containersFull) {
    const meta = nodeTree.get(containerFullId);
    if (!meta) continue;
    const containerId = containerIdForFull(containerFullId);

    const parentContainerId =
      meta.parentFullId && isContainerFull(meta.parentFullId) ? containerIdForFull(meta.parentFullId) : null;

    const childrenFull = childrenOfFull.get(containerFullId) ?? [];
    const childrenNodeIds = childrenFull.map(containerIdForFull);

    containers.push({
      id: containerId,
      fullId: containerFullId,
      label: meta.label,
      parent: parentContainerId,
      depth: meta.depth,
      children: childrenNodeIds,
    });
  }

  return {
    direction,
    title,
    nodes,
    containers,
    edges,
    sqlTableRootFullIds,
    classRootFullIds,
    topLevelDiagramIds,
    warnings,
  };
}

const CLASS_PROPERTY_NAME_BLOCKLIST = new Set([
  'shape',
  'label',
  'icon',
  'near',
  'tooltip',
  'link',
  'width',
  'height',
  'direction',
]);

function mermaidClassDiagramId(d2NodeId: string): string {
  let s = leafId(d2NodeId).replace(/[^a-zA-Z0-9_]/g, '_');
  if (/^\d/.test(s)) s = `_${s}`;
  return s || 'Class';
}

function sanitizeMermaidClassName(raw: string): string {
  const base = stripOuterQuotes(raw).trim();
  let s = base.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+/, '').replace(/_+$/, '');
  if (!s) s = hashedMermaidIdFallback(raw);
  if (/^\d/.test(s)) s = `_${s}`;
  return s;
}

function buildClassDiagramIdMap(
  graph: ReturnType<typeof parseD2Graph>,
  classRootFullIds: string[],
): Map<string, string> {
  const byFull = new Map<string, string>();
  const nodeByFull = new Map(graph.nodes.map((n) => [stripOuterQuotes(n.fullId).trim(), n] as const));

  const used = new Set<string>();
  for (const rawFullId of classRootFullIds) {
    const fullId = stripOuterQuotes(rawFullId).trim();
    const node = nodeByFull.get(fullId);
    const preferred = node?.label ? stripOuterQuotes(node.label).trim() : '';
    const fallback = leafId(fullId);

    let id = sanitizeMermaidClassName(preferred || fallback || fullId);
    if (used.has(id)) {
      let n = 2;
      while (used.has(`${id}_${n}`)) n++;
      id = `${id}_${n}`;
    }
    used.add(id);
    byFull.set(rawFullId, id);
  }

  return byFull;
}

/** Lines inside a class `{ ... }` at brace depth 1 (immediate body lines only). */
function linesInBlockDepthOne(lines: string[], range: { startLine: number; endLine: number }): string[] {
  const out: string[] = [];
  let braceDepth = 0;
  for (let i = range.startLine; i <= range.endLine; i++) {
    const line = lines[i] ?? '';
    if (i === range.startLine) {
      braceDepth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
      continue;
    }
    if (i > range.startLine && i < range.endLine && braceDepth === 1) {
      const t = line.trim();
      if (t && !t.startsWith('#') && !t.startsWith('//')) out.push(line);
    }
    if (i !== range.startLine) {
      braceDepth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    }
  }
  return out;
}

function emitMermaidClassMemberLine(line: string): string | null {
  const m = line.match(FIELD_PATTERN_REGEX);
  if (!m) return null;
  const vis = m[1] || '';
  const name = m[2].trim();
  if (CLASS_PROPERTY_NAME_BLOCKLIST.has(name) || name.includes('.')) return null;
  const paren = m[3] || '';
  const typePart = m[4].trim();
  if (!typePart) return null;

  const normalizeType = (t: string) => {
    const tt = t.trim();
    if (!tt) return tt;
    // Match common Mermaid classDiagram style: `String` rather than `string`.
    if (/^string$/i.test(tt)) return 'String';
    return tt;
  };

  const normalizedType = normalizeType(typePart);
  if (paren) {
    return `${vis}${name}${paren} ${normalizedType}`.replace(/\s+/g, ' ').trim();
  }
  return `${vis}${normalizedType} ${name}`.replace(/\s+/g, ' ').trim();
}

function shouldUseClassDiagramOutput(d2Code: string, classRootFullIds: string[]): boolean {
  return getDiagramType(d2Code) === 'class' && classRootFullIds.length > 0;
}

function classDiagramLinkOp(direction: IRDirection): string {
  switch (direction) {
    case '<-':
      return '<--';
    case '<->':
      return '<-->';
    case '--':
      return '--';
    case '->':
    default:
      return '-->';
  }
}

function parseClassDiagramCardinalities(label: string): {
  relationLabel: string;
  left?: string;
  right?: string;
} {
  const raw = stripOuterQuotes(label).trim();
  const m = raw.match(/^(.*?)(?:\s*\(([^()]+)\))\s*$/);
  if (!m) return { relationLabel: raw };
  const relationLabel = (m[1] ?? '').trim();
  const card = (m[2] ?? '').trim();

  const parts = card.split(':').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 2) {
    const [left, right] = parts;
    return { relationLabel: relationLabel || raw, left, right };
  }

  return { relationLabel: raw };
}

/** U+2236 RATIO — visually like ':'. Mermaid classDiagram treats ASCII ':' in relation labels as syntax. */
const MERMAID_SAFE_RATIO = '\u2236';

function sanitizeClassDiagramRelationLabel(label: string): string {
  return escapeLabelForMermaid(label).replace(/:/g, MERMAID_SAFE_RATIO);
}

function codegenMermaidClassDiagram(
  d2Code: string,
  graph: ReturnType<typeof parseD2Graph>,
  classRootFullIds: string[],
): { mermaid: string; warnings: string[] } {
  const warnings = graph.warnings.filter((w) => w !== 'No edges parsed from D2 input.');
  const dir =
    graph.direction === 'LR'
      ? 'LR'
      : graph.direction === 'RL'
        ? 'RL'
        : graph.direction === 'BT'
          ? 'BT'
          : 'TB';
  // Match common Mermaid classDiagram output style: no title comment / direction line.
  const classSet = new Set(classRootFullIds);
  const classIdByFullId = buildClassDiagramIdMap(graph, classRootFullIds);
  const srcLines = d2Code.split('\n');
  const out: string[] = [];

  out.push('classDiagram');
  out.push('');

  for (const classFullId of classRootFullIds) {
    const cid = classIdByFullId.get(classFullId) ?? mermaidClassDiagramId(classFullId);
    const range = findNodeRange(srcLines, classFullId);
    out.push(`class ${cid} {`);
    if (range) {
      for (const rawLine of linesInBlockDepthOne(srcLines, range)) {
        const mem = emitMermaidClassMemberLine(rawLine);
        if (mem) out.push(`    ${mem}`);
      }
    }
    out.push('}');
    out.push('');
  }

  for (const e of graph.edges) {
    const from = classIdByFullId.get(e.fromFull) ?? mermaidClassDiagramId(e.fromFull);
    const to = classIdByFullId.get(e.toFull) ?? mermaidClassDiagramId(e.toFull);
    if (!classSet.has(e.fromFull) || !classSet.has(e.toFull)) continue;
    const op = classDiagramLinkOp(e.direction);
    if (e.label) {
      const { relationLabel, left, right } = parseClassDiagramCardinalities(e.label);
      const safeLabel = relationLabel ? sanitizeClassDiagramRelationLabel(relationLabel) : '';
      if (left && right) {
        if (safeLabel) out.push(`${from} "${left}" ${op} "${right}" ${to} : ${safeLabel}`);
        else out.push(`${from} "${left}" ${op} "${right}" ${to}`);
      } else {
        if (safeLabel) out.push(`${from} ${op} ${to} : ${safeLabel}`);
        else out.push(`${from} ${op} ${to}`);
      }
    } else {
      out.push(`${from} ${op} ${to}`);
    }
  }

  return { mermaid: out.join('\n').replace(/\n\n+$/, '\n'), warnings };
}

function extractErdTitleComment(d2Code: string): string | null {
  const primary = extractTitleFromD2Code(d2Code);
  const lines = d2Code.split('\n');
  const titleLine = lines.findIndex((l) => l.trim().startsWith('title:'));
  if (titleLine < 0) return primary;

  let depth = 0;
  let inMd = false;
  let subtitle: string | null = null;

  for (let i = titleLine; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();

    if (i === titleLine) {
      depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
      continue;
    }

    if (inMd) {
      if (t === '|') inMd = false;
      else {
        const m = line.match(/\*([^*]+)\*/);
        if (m) subtitle = m[1].replace(/\s+/g, ' ').trim();
      }
    } else if (/\blabel:\s*\|\s*md\b/.test(line)) {
      inMd = true;
    }

    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (depth <= 0) break;
  }

  if (primary && subtitle) return `${primary} — ${subtitle}`;
  return primary;
}

type SequenceArrowToken = '-->' | '->' | '<--' | '<-' | '<->' | '--';

function escapeSequenceMessage(label: string): string {
  return stripOuterQuotes(label)
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/"/g, '\\"');
}

function quoteIfNeededSequenceLabel(label: string): string {
  // Mermaid identifiers can be unquoted, but labels containing spaces or punctuation should be quoted.
  return /^[A-Za-z0-9_]+$/.test(label) ? label : `"${label.replace(/"/g, '\\"')}"`;
}

function sanitizeSequenceParticipantId(label: string): string {
  const base = label
    .trim()
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+/, '')
    .replace(/_+$/, '');
  if (!base) return hashedMermaidIdFallback(label);
  if (!/^[A-Za-z_]/.test(base)) return `p_${base}`;
  return base;
}

function normalizeSequenceParticipantLabel(label: string): string {
  return stripOuterQuotes(label).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

function scanD2SequenceEdges(d2Code: string): {
  edges: { fromFull: string; toFull: string; arrow: SequenceArrowToken; label: string | null }[];
  warnings: string[];
} {
  const lines = d2Code.split('\n');
  const edges: { fromFull: string; toFull: string; arrow: SequenceArrowToken; label: string | null }[] = [];
  const warnings: string[] = [];

  let insideMarkdown = false;

  const diagramType = getDiagramType(d2Code);

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i]?.trim() ?? '';

    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

    if (trimmed.includes('|md') || trimmed === '|') {
      insideMarkdown = !insideMarkdown;
      continue;
    }
    if (insideMarkdown) continue;

    if (!containsArrow(trimmed)) continue;
    if (trimmed.startsWith('style.') || trimmed.startsWith('shape:') || trimmed.startsWith('label:')) continue;

    const blockRange = findBlockRange(lines, i);
    const lineForEdge = (lines[i] ?? '').trim();

    const edgePart = extractEdgePart(lineForEdge);
    const m = edgePart.match(/(.+?)\s*(-->|->|<--|<-|<->|--)\s*(.+)/);
    if (!m) {
      i = blockRange.endLine;
      continue;
    }

    const fromFull = m[1].trim();
    const arrow = m[2] as SequenceArrowToken;
    const toFull = m[3].trim();

    // Prefer parser label (supports both inline `a -> b: "x"` and block `label:`).
    // Fall back to the inline label extractor when parsing fails.
    let label: string | null = null;
    try {
      const elementLines = lines.slice(blockRange.startLine, blockRange.endLine + 1);
      const elementCode = elementLines.join('\n');
      const parsed = parseEdge(elementCode, 0, elementLines.length - 1, '', diagramType);
      if (parsed && parsed.type === 'edge' && 'label' in parsed.data && typeof (parsed.data as any).label === 'string') {
        label = (parsed.data as any).label as string;
      } else {
        label = extractEdgeLabel(lineForEdge);
      }
    } catch {
      label = extractEdgeLabel(lineForEdge);
    }

    edges.push({ fromFull, toFull, arrow, label });
    i = blockRange.endLine;
  }

  if (edges.length === 0) warnings.push('No edges parsed from D2 input.');
  return { edges, warnings };
}

function codegenMermaidSequenceDiagram(d2Code: string): { mermaid: string; warnings: string[] } {
  const warnings: string[] = [];
  const title = extractErdTitleComment(d2Code) ?? extractTitleFromD2Code(d2Code);

  const { edges, warnings: edgeWarnings } = scanD2SequenceEdges(d2Code);
  warnings.push(...edgeWarnings);

  // Build a map of node-id -> display label so participant labels reflect edits
  // done through the bottom properties panel (which writes `label:` into node blocks).
  const nodeLabelByFullId = new Map<string, string>();
  try {
    const graph = parseD2Graph(d2Code);
    for (const n of graph.nodes) {
      nodeLabelByFullId.set(stripOuterQuotes(n.fullId).trim(), normalizeSequenceParticipantLabel(n.label));
    }
  } catch {
    // ignore; we can fall back to node ids
  }

  // Participants are inferred from edge endpoints, in first-seen order.
  const participantsByFull = new Map<string, { id: string; label: string }>();
  const usedIds = new Set<string>();
  const participantOrder: string[] = [];

  const ensureParticipant = (fullId: string) => {
    if (participantsByFull.has(fullId)) return;
    const normalizedFullId = stripOuterQuotes(fullId).trim();
    const d2IdLeaf = stripOuterQuotes(leafId(normalizedFullId)).trim();
    const label = nodeLabelByFullId.get(normalizedFullId) ?? normalizeSequenceParticipantLabel(d2IdLeaf);
    let id = sanitizeSequenceParticipantId(d2IdLeaf);
    if (usedIds.has(id)) {
      let n = 2;
      while (usedIds.has(`${id}_${n}`)) n++;
      id = `${id}_${n}`;
    }
    usedIds.add(id);
    participantsByFull.set(fullId, { id, label: label || d2IdLeaf || fullId });
    participantOrder.push(fullId);
  };

  for (const e of edges) {
    ensureParticipant(e.fromFull);
    ensureParticipant(e.toFull);
  }

  const out: string[] = [];
  if (title) out.push(`%% Title: ${escapeTitleForComment(title)}`);
  out.push('sequenceDiagram');
  out.push('');

  const indent = '    ';
  for (const fullId of participantOrder) {
    const p = participantsByFull.get(fullId);
    if (!p) continue;
    const id = p.id;
    const label = p.label;
    if (id === label && /^[A-Za-z_][\w]*$/.test(label)) {
      out.push(`${indent}participant ${id}`);
    } else {
      out.push(`${indent}participant ${id} as ${quoteIfNeededSequenceLabel(label)}`);
    }
  }

  out.push('');
  for (const e of edges) {
    const from = participantsByFull.get(e.fromFull);
    const to = participantsByFull.get(e.toFull);
    if (!from || !to) continue;

    let fromId = from.id;
    let toId = to.id;
    let arrowOp: string;

    switch (e.arrow) {
      case '->':
        arrowOp = '->>';
        break;
      case '-->':
        arrowOp = '-->>';
        break;
      case '<-':
        arrowOp = '->>';
        [fromId, toId] = [toId, fromId];
        break;
      case '<--':
        arrowOp = '-->>';
        [fromId, toId] = [toId, fromId];
        break;
      case '<->':
        arrowOp = '->>';
        warnings.push('Bidirectional (<->) edge approximated as a single message.');
        break;
      case '--':
      default:
        arrowOp = '->>';
        warnings.push('Undirected (--) edge approximated as a single message.');
        break;
    }

    if (e.label) {
      out.push(`${indent}${fromId} ${arrowOp} ${toId}: ${escapeSequenceMessage(e.label)}`);
    } else {
      out.push(`${indent}${fromId} ${arrowOp} ${toId}`);
    }
  }

  return { mermaid: out.join('\n').replace(/\n\n+$/, '\n'), warnings };
}

function mapConstraintToErTags(constraint: string | undefined): string | undefined {
  if (!constraint) return undefined;
  const x = constraint.trim().toLowerCase().replace(/-/g, '_');
  if (x === 'primary_key') return 'PK';
  if (x === 'foreign_key') return 'FK';
  if (x === 'unique') return 'UK';
  return undefined;
}

function simplifyErDisplayType(raw: string): string {
  let t = stripOuterQuotes(raw).trim();
  if (/^enum\b/i.test(t)) return 'enum';
  t = t.replace(/\([^)]*\)/g, '').trim();
  const first = t.split(/\s+/)[0];
  return first || 'unknown';
}

function parseSqlTableColumnLine(line: string): { name: string; type: string; constraint?: string } | null {
  const m = line.match(FIELD_PATTERN_REGEX);
  if (!m) return null;
  const name = m[2].trim();
  if (['shape', 'label', 'icon'].includes(name)) return null;
  const typeRaw = m[4].trim();
  const inner = m[5]?.trim();
  let constraint: string | undefined;
  if (inner) {
    const c = inner.match(/constraint:\s*([\w-]+)/);
    if (c) constraint = c[1];
  }
  return { name, type: typeRaw, constraint };
}

function erEntityNameFromTableId(tableFullId: string): string {
  const leaf = leafId(tableFullId);
  return leaf.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
}

function sanitizeMermaidErEntityName(raw: string): string {
  const base = stripOuterQuotes(raw).trim();
  let s = base
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+/, '')
    .replace(/_+$/, '')
    .toUpperCase();
  if (!s) s = hashedMermaidIdFallback(raw).toUpperCase();
  if (/^\d/.test(s)) s = `E_${s}`;
  return s;
}

function extractExplicitNodeLabelFromRange(
  srcLines: string[],
  range: { startLine: number; endLine: number },
): string | null {
  let braceDepth = 0;
  let inMd = false;
  const md: string[] = [];

  for (let i = range.startLine; i <= range.endLine; i++) {
    const line = srcLines[i] ?? '';
    const trimmed = line.trim();

    const openBraces = (line.match(/\{/g) || []).length;
    const closeBraces = (line.match(/\}/g) || []).length;

    if (i === range.startLine) {
      braceDepth += openBraces - closeBraces;
      continue;
    }

    if (braceDepth === 1) {
      if (inMd) {
        if (trimmed === '|') {
          const text = md.join(' ').replace(/\s+/g, ' ').trim();
          return text || null;
        }
        if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('//')) md.push(trimmed);
      } else {
        if (/^label:\s*\|\s*md\b/i.test(trimmed)) {
          inMd = true;
        } else {
          const m = trimmed.match(/^label:\s*(.+?)\s*$/);
          if (m) {
            const raw = m[1] ?? '';
            const val = stripOuterQuotes(raw).trim();
            return val || null;
          }
        }
      }
    }

    braceDepth += openBraces - closeBraces;
    if (braceDepth <= 0) break;
  }

  return null;
}

function buildErEntityNameMap(
  d2Code: string,
  sqlTableRootFullIds: string[],
): Map<string, string> {
  const byFull = new Map<string, string>();
  const srcLines = d2Code.split('\n');

  const used = new Set<string>();
  for (const rawFullId of sqlTableRootFullIds) {
    const fullId = stripOuterQuotes(rawFullId).trim();
    const range = findNodeRange(srcLines, rawFullId);
    const preferred = range ? extractExplicitNodeLabelFromRange(srcLines, range) ?? '' : '';
    const fallback = leafId(fullId);

    let ent = sanitizeMermaidErEntityName(preferred || fallback || fullId);
    if (used.has(ent)) {
      let n = 2;
      while (used.has(`${ent}_${n}`)) n++;
      ent = `${ent}_${n}`;
    }
    used.add(ent);
    byFull.set(rawFullId, ent);
  }

  return byFull;
}

/** True when every endpoint is a dotted field ref (e.g. users.id). Mixed architecture + ERD uses flowchart instead. */
function edgesAreErdColumnStyle(edges: IREdge[]): boolean {
  if (edges.length === 0) return true;
  return edges.every((e) => e.fromFull.includes('.') && e.toFull.includes('.'));
}

function shouldUseErDiagramOutput(d2Code: string, sqlTableRootFullIds: string[], edges: IREdge[]): boolean {
  return (
    getDiagramType(d2Code) === 'erd' &&
    sqlTableRootFullIds.length > 0 &&
    edgesAreErdColumnStyle(edges)
  );
}

function codegenMermaidErd(
  d2Code: string,
  graph: ReturnType<typeof parseD2Graph>,
  sqlTableRootFullIds: string[],
): { mermaid: string; warnings: string[] } {
  const warnings = graph.warnings.filter((w) => w !== 'No edges parsed from D2 input.');
  const out: string[] = [];
  const title = extractErdTitleComment(d2Code);
  if (title) out.push(`%% Title: ${escapeTitleForComment(title)}`);
  out.push('erDiagram');

  const tableSet = new Set(sqlTableRootFullIds);
  const entityNameByTableFullId = buildErEntityNameMap(d2Code, sqlTableRootFullIds);
  const entityName = (tableFullId: string) => entityNameByTableFullId.get(tableFullId) ?? erEntityNameFromTableId(tableFullId);
  const srcLines = d2Code.split('\n');

  for (const tableFullId of sqlTableRootFullIds) {
    const ent = entityName(tableFullId);
    const range = findNodeRange(srcLines, tableFullId);
    out.push('');
    out.push(`    ${ent} {`);
    if (range) {
      const children = getDirectChildNodeIds(d2Code, tableFullId);
      for (const childFull of children) {
        const cr = findNodeRange(srcLines, childFull);
        if (!cr) continue;
        const decl = srcLines[cr.startLine] ?? '';
        const col = parseSqlTableColumnLine(decl);
        if (!col) continue;
        const typeDisp = simplifyErDisplayType(col.type);
        const tag = mapConstraintToErTags(col.constraint);
        const tail = tag ? ` ${tag}` : '';
        out.push(`        ${typeDisp} ${col.name}${tail}`);
      }
    }
    out.push('    }');
  }

  out.push('');
  for (const e of graph.edges) {
    const ff = e.fromFull;
    const tf = e.toFull;
    const fi = ff.lastIndexOf('.');
    const ti = tf.lastIndexOf('.');
    if (fi <= 0 || ti <= 0) continue;
    const fromTable = ff.slice(0, fi);
    const toTable = tf.slice(0, ti);
    if (!tableSet.has(fromTable) || !tableSet.has(toTable)) continue;
    const left = entityName(fromTable);
    const right = entityName(toTable);
    const lab = e.label ? escapeLabelForMermaid(e.label) : '1:N';
    out.push(`    ${left} ||--o{ ${right} : "${lab}"`);
  }

  return { mermaid: out.join('\n'), warnings };
}

function codegenMermaid(graph: ReturnType<typeof parseD2Graph>): { mermaid: string; warnings: string[] } {
  const { direction, title, nodes, containers, edges, topLevelDiagramIds } = graph;
  const warnings = [...graph.warnings];

  const declared = new Set<string>();
  const lines: string[] = [];

  if (title) lines.push(`%% Title: ${escapeTitleForComment(title)}`);
  lines.push(`flowchart ${direction}`);
  lines.push('');

  const indent = '    ';
  const containerIdSet = new Set(containers.map((c) => c.id));
  const nodesById = new Map(nodes.map((n) => [n.id, n]));

  const EMIT_COLOR_STYLES = false;

  // Containers are represented only by subgraphs; avoid duplicating the same id as a node + subgraph.
  const shouldEmitNodeShape = (node: IRNode): boolean => !node.isContainer;

  const emitNodeShape = (node: IRNode, lineIndent: string = indent) => {
    if (declared.has(node.id)) return;
    if (!shouldEmitNodeShape(node)) return;
    const shapeLine = emitNodeLine(node);
    if (!shapeLine) return;
    lines.push(`${lineIndent}${shapeLine}`);
    declared.add(node.id);
  };

  const containersByParent = new Map<string | null, IRContainer[]>();
  for (const c of containers) {
    const key = c.parent;
    const arr = containersByParent.get(key) ?? [];
    arr.push(c);
    containersByParent.set(key, arr);
  }

  const emitContainerSubgraph = (container: IRContainer, baseIndent: string) => {
    const containerLabel = escapeContainerLabelForMermaid(container.label);
    lines.push(`${baseIndent}subgraph ${container.id}["${containerLabel}"]`);
    const inner = baseIndent + indent;

    for (const childNodeId of container.children) {
      const childNode = nodesById.get(childNodeId);
      if (!childNode) continue;

      if (!containerIdSet.has(childNodeId)) {
        emitNodeShape(childNode, inner);
        continue;
      }

      emitNodeShape(childNode, inner);
      const nestedContainer = containers.find((c) => c.id === childNodeId);
      if (nestedContainer) emitContainerSubgraph(nestedContainer, inner);
    }

    lines.push(`${baseIndent}end`);
  };

  const rootContainers = containersByParent.get(null) ?? [];

  for (const tlId of topLevelDiagramIds) {
    const asContainer = rootContainers.find((c) => c.fullId === tlId);
    if (asContainer) {
      emitContainerSubgraph(asContainer, indent);
      lines.push('');
      continue;
    }
    const tlNode = nodes.find(
      (n) => n.fullId === tlId && n.parent === null && !containerIdSet.has(n.id) && !n.isContainer,
    );
    if (tlNode) {
      emitNodeShape(tlNode, indent);
      lines.push('');
    }
  }

  if (EMIT_COLOR_STYLES) {
    // Emit color styles via Mermaid `classDef`/`class`.
    // Note: we intentionally ignore other D2 `style.*` fields and only map fill/stroke colors.
    const colorClassDefLines: string[] = [];
    const colorClassAssignmentLines: string[] = [];

    for (const node of nodes) {
      if (!declared.has(node.id)) continue;
      const fill = node.style?.fill;
      const stroke = node.style?.stroke;
      const color =
        node.style?.fontColor ??
        stroke ??
        (fill ? pickReadableTextColor(fill) : undefined);

      if (!fill && !stroke && !color) continue;
      const parts: string[] = [];
      if (fill) parts.push(`fill:${fill}`);
      if (stroke) parts.push(`stroke:${stroke}`);
      if (color) parts.push(`color:${color}`);

      const className = `cls_${node.id}`;
      colorClassDefLines.push(`classDef ${className} ${parts.join(',')}`);
      colorClassAssignmentLines.push(`class ${node.id} ${className}`);
    }

    if (colorClassDefLines.length > 0) {
      lines.push('');
      lines.push(...colorClassDefLines);
      lines.push(...colorClassAssignmentLines);
    }
  }

  lines.push('');
  for (const e of edges) {
    const op = mermaidEdgeOp(e.direction);
    if (e.label) {
      lines.push(`${indent}${e.from} ${op}|"${escapeEdgeLabelForMermaid(e.label)}"| ${e.to}`);
    } else {
      lines.push(`${indent}${e.from} ${op} ${e.to}`);
    }
  }

  for (const e of edges) {
    if (!declared.has(e.from) || !declared.has(e.to)) {
      warnings.push(`Edge uses undeclared node id(s): ${e.from} -> ${e.to}`);
    }
  }

  return { mermaid: lines.join('\n'), warnings };
}

export function d2ToMermaid(d2Code: string): D2ToMermaidResult {
  const source = d2Code ?? '';
  if (!source.trim()) return { mermaid: '', warnings: ['Empty D2 input.'] };

  if (getDiagramType(source) === 'sequence') {
    return codegenMermaidSequenceDiagram(source);
  }

  const graph = parseD2Graph(source);
  if (shouldUseErDiagramOutput(source, graph.sqlTableRootFullIds, graph.edges)) {
    return codegenMermaidErd(source, graph, graph.sqlTableRootFullIds);
  }
  if (shouldUseClassDiagramOutput(source, graph.classRootFullIds)) {
    return codegenMermaidClassDiagram(source, graph, graph.classRootFullIds);
  }
  return codegenMermaid(graph);
}

