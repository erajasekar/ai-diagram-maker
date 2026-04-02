/**
 * Helpers for diagram canvas editing: list containers, generate unique ids,
 * container detection for move-to-container / remove-from-container / delete-container.
 */

import { findNodeRange, extractEdgePart, containsArrow } from '@/lib/d2-document/line-scanner';

const NODE_DECLARATION = /^([A-Za-z_][\w.-]*)\s*:/;
/** Matches a line that is a nested node declaration (has leading indent) */
const NESTED_NODE_DECLARATION = /^\s+([A-Za-z_][\w.-]*)\s*:/;
/** Matches minimal nested node id-only line (e.g. "    child_1" or "    child_1 {") */
const NESTED_MINIMAL_ID = /^\s+([A-Za-z_][\w.-]*)\s*(?:\s*:|$|\s*\{|[#\/])/;
/** D2 property keys that are not nested nodes — exclude these when counting direct children */
const NESTED_PROPERTY_KEYS = new Set(['shape', 'label', 'icon', 'tooltip', 'link', 'near', 'direction', 'style']);

function isD2PropertyKeyId(id: string): boolean {
  const key = id.trim().toLowerCase();
  if (!key) return false;
  if (key === 'direction') return true;
  if (key === 'style' || key.startsWith('style.')) return true;
  if (key === 'tooltip' || key.startsWith('tooltip.')) return true;
  if (key === 'link' || key.startsWith('link.')) return true;
  if (key === 'near') return true;
  // Dotted property keys like "style.fill" end up as nodes if not excluded.
  if (key.includes('.')) {
    const prefix = key.split('.')[0];
    if (prefix && ['style', 'tooltip', 'link'].includes(prefix)) return true;
  }
  return false;
}

/**
 * Returns top-level node IDs (and optional labels) from D2 code.
 * Used by getContainerNodes and unique id generation.
 * Only considers root-level declarations (no indent or same indent as first line).
 * Skips lines that are edges (contain ->, <-, --).
 */
export function getTopLevelNodeIds(d2Code: string): { id: string; label?: string }[] {
  const lines = d2Code.split('\n');
  const result: { id: string; label?: string }[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line !== line.trimStart()) continue; // only root-level (no leading indent)
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    // Skip edge lines
    if (trimmed.includes('->') || trimmed.includes('<-') || trimmed.includes('--')) continue;
    const match = trimmed.match(NODE_DECLARATION);
    if (!match) continue;
    const id = match[1].trim();
    if (isD2PropertyKeyId(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    // Optional label: "id: My Label" or "id: My Label {"
    const afterColon = trimmed.slice(match[0].length).trim();
    const labelMatch = afterColon.match(/^["']?([^"{]+)["']?\s*\{?/);
    const label = labelMatch ? labelMatch[1].trim() : undefined;
    result.push({ id, label: label || id });
  }

  return result;
}

/**
 * Collect all top-level node identifiers from D2 code (colon form and minimal id-only).
 * Only considers root-level lines (no leading indent). Used to avoid duplicate IDs
 * when generating new child/container ids.
 */
export function collectAllTopLevelNodeIds(d2Code: string): Set<string> {
  const existingIds = new Set<string>(getTopLevelNodeIds(d2Code).map((c) => c.id));
  const lines = d2Code.split('\n');
  for (const rawLine of lines) {
    if (rawLine.trimStart() !== rawLine) continue;
    const line = rawLine.trim();
    if (!line || line.startsWith('//') || line.startsWith('#')) continue;
    const colonMatch = line.match(/^([A-Za-z_][\w.-]*)\s*:/);
    if (colonMatch) {
      existingIds.add(colonMatch[1]);
      continue;
    }
    const minimalIdMatch = line.match(/^([A-Za-z_][\w.-]*)\s*(?:$|[#\/])/);
    if (minimalIdMatch) {
      existingIds.add(minimalIdMatch[1]);
    }
  }
  return existingIds;
}

/**
 * Generate a unique node id for a new child or container.
 * Uses existingIds to avoid collision.
 */
export function generateUniqueNodeId(prefix: string, existingIds: Set<string>): string {
  let n = 1;
  let id = `${prefix}_${n}`;
  while (existingIds.has(id)) {
    n++;
    id = `${prefix}_${n}`;
  }
  return id;
}

/**
 * Returns the parent node id if the node is nested (dotted path), else null.
 * e.g. "container_1.untitled_node" -> "container_1"
 */
export function getParentNodeId(nodeId: string): string | null {
  if (!nodeId || !nodeId.includes('.')) return null;
  return nodeId.split('.').slice(0, -1).join('.');
}

/**
 * Returns true if the given node has at least one direct child node (is a container).
 */
export function hasChildNodes(d2Code: string, nodeId: string): boolean {
  return getDirectChildNodeIds(d2Code, nodeId).length > 0;
}

/**
 * Returns full ids of direct children of a node (nodes declared inside its block).
 * Used for "delete container" to reparent children to top level first.
 */
export function getDirectChildNodeIds(d2Code: string, parentId: string): string[] {
  const lines = d2Code.split('\n');
  const range = findNodeRange(lines, parentId);
  if (!range || range.endLine <= range.startLine) return [];
  if (!lines[range.startLine]?.includes('{')) return [];
  const childIds: string[] = [];
  // Brace depth within this node's block. Only declarations at depth 1 are direct
  // children; deeper lines belong to nested containers.
  let braceDepth = 0;
  let inPipeBlock = false;
  const PIPE_BLOCK_START = /^([A-Za-z_][\w.-]*):\s*\|\s*[A-Za-z][\w-]*\s*$/;
  for (let i = range.startLine; i <= range.endLine; i++) {
    const line = lines[i] ?? '';
    if (i > range.startLine && i < range.endLine && braceDepth === 1) {
      const trimmed = line.trim();

      // Skip any D2 pipe blocks (label: |md, astContent: |json, tooltip: |md, etc.).
      // Without this, content lines like "Auth: ..." or "voice: {...}" are mis-detected
      // as child nodes, which breaks container detection and Mermaid output.
      const pipeStart = !inPipeBlock ? trimmed.match(PIPE_BLOCK_START) : null;
      if (pipeStart) {
        // Pipe blocks (e.g. `label: |md ... |`, `tooltip: |md ... |`) are properties, not child nodes.
        inPipeBlock = true;
        continue;
      } else if (inPipeBlock) {
        if (trimmed === '|') inPipeBlock = false;
        continue;
      }

      const match = line.match(NESTED_NODE_DECLARATION);
      if (match) {
        const localId = match[1].trim();
        if (localId.includes('.')) {
          continue;
        }
        if (NESTED_PROPERTY_KEYS.has(localId) || isD2PropertyKeyId(localId)) {
          continue;
        }

        // Treat `childId:` lines as nested nodes only when they look like node declarations,
        // not simple key/value properties.
        const afterColon = line.slice(line.indexOf(':') + 1).trim();
        const looksLikeNodeBlock = afterColon.startsWith('{') || afterColon.endsWith('{') || afterColon === '';
        if (!looksLikeNodeBlock) continue;

        childIds.push(parentId + '.' + localId);
      } else {
        const minimalMatch = line.match(NESTED_MINIMAL_ID);
        if (minimalMatch) {
          const localId = minimalMatch[1].trim();
          if (localId.includes('.')) continue;
          if (NESTED_PROPERTY_KEYS.has(localId) || isD2PropertyKeyId(localId)) continue;
          childIds.push(parentId + '.' + localId);
        }
      }
    }
    braceDepth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
  }
  return childIds;
}

/**
 * Returns nodes that are containers (have at least one direct child node).
 * Used for "Move to container" popover list and "Create new" when none exist.
 */
export function getContainerNodes(d2Code: string): { id: string; label?: string }[] {
  const topLevel = getTopLevelNodeIds(d2Code);
  const lines = d2Code.split('\n');
  const result: { id: string; label?: string }[] = [];
  for (const { id, label } of topLevel) {
    const range = findNodeRange(lines, id);
    if (!range || range.endLine <= range.startLine) continue;
    if (!lines[range.startLine]?.includes('{')) continue;
    let hasChild = false;
    for (let i = range.startLine + 1; i < range.endLine; i++) {
      if (NESTED_NODE_DECLARATION.test(lines[i] ?? '') || NESTED_MINIMAL_ID.test(lines[i] ?? '')) {
        hasChild = true;
        break;
      }
    }
    if (hasChild) result.push({ id, label: label ?? id });
  }
  return result;
}

const EDGE_ARROW = /(.+?)\s*(-->|->|<--|<-|<->|--)\s*(.+)/;

/**
 * After moving a node into a subgraph, rewrite edge references so that
 * edges that referenced the node by its short id now use the full dotted path.
 * This prevents the layout from rendering a duplicate shape for the edge target/source.
 */
export function updateEdgeReferencesAfterReparent(
  d2Code: string,
  movedNodeId: string,
  newParentId: string
): string {
  const leafId = movedNodeId.includes('.') ? movedNodeId.split('.').pop()! : movedNodeId;
  const newFullPath = `${newParentId}.${leafId}`;
  const lines = d2Code.split('\n');
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!containsArrow(trimmed)) {
      out.push(line);
      continue;
    }
    const edgePart = extractEdgePart(trimmed);
    const match = edgePart.match(EDGE_ARROW);
    if (!match) {
      out.push(line);
      continue;
    }
    let source = match[1].trim();
    let target = match[3].trim();
    const arrow = match[2];
    // Rewrite both leaf-id references and full dotted path (e.g. old.parent.child -> new.parent.child)
    const needSource = (source === leafId && !source.includes('.')) || source === movedNodeId;
    const needTarget = (target === leafId && !target.includes('.')) || target === movedNodeId;
    if (!needSource && !needTarget) {
      out.push(line);
      continue;
    }
    if (needSource) source = newFullPath;
    if (needTarget) target = newFullPath;
    const newEdgePart = `${source} ${arrow} ${target}`;
    const prefix = line.match(/^\s*/)?.[0] ?? '';
    out.push(prefix + trimmed.replace(edgePart, newEdgePart));
  }

  return out.join('\n');
}

/**
 * After removing a node from a container and deleting the (now empty) container,
 * rewrite edge references from the dotted path back to the short id.
 * e.g. "x -> container_1.child_1" becomes "x -> child_1".
 */
export function updateEdgeReferencesAfterRemoveFromSubgraph(
  d2Code: string,
  movedNodeId: string,
  removedParentId: string
): string {
  const leafId = movedNodeId.includes('.') ? movedNodeId.split('.').pop()! : movedNodeId;
  const dottedPath = `${removedParentId}.${leafId}`;
  const lines = d2Code.split('\n');
  const out: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!containsArrow(trimmed)) {
      out.push(line);
      continue;
    }
    const edgePart = extractEdgePart(trimmed);
    const match = edgePart.match(EDGE_ARROW);
    if (!match) {
      out.push(line);
      continue;
    }
    let source = match[1].trim();
    let target = match[3].trim();
    const arrow = match[2];
    if (source === dottedPath) source = leafId;
    if (target === dottedPath) target = leafId;
    if (source === match[1].trim() && target === match[3].trim()) {
      out.push(line);
      continue;
    }
    const newEdgePart = `${source} ${arrow} ${target}`;
    const prefix = line.match(/^\s*/)?.[0] ?? '';
    out.push(prefix + trimmed.replace(edgePart, newEdgePart));
  }

  return out.join('\n');
}
