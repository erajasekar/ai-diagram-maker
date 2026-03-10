/**
 * D2Code: the main entry point for the D2 document abstraction.
 *
 * Provides a fluent, selector-based API for reading and modifying
 * D2 source code without regex in consumer code.
 *
 * Diagram canvas editing features (add node, delete node, add connection,
 * delete connection, move to container) are implemented via this module:
 * - addNode(), addEdge() — add node, add connection
 * - deleteNode(), deleteEdge() — delete node, delete connection
 * - reparentNode() — move to container
 *
 * @example
 * ```typescript
 * const d2 = D2Code.parse(source);
 *
 * d2.node("myNode").set("style.fill", "#FF0000");
 * d2.edge("a -> b").set("label", "uses");
 * d2.at(5, 12).set("style.stroke", "#000");
 * d2.replaceValues({ "#1E3A5F": "#FF0000" });
 *
 * const result = d2.toString();
 * ```
 */

import type { D2CodeInterface, D2SelectorInterface } from './types';
import { D2Selector } from './d2-selector';
import { findNodeRange, findEdgeRange } from './line-scanner';
import { replaceStyleValues } from './property-ops';
import {
  deleteRange,
  insertLines,
  findAllEdgeRangesForNode,
  findAllEdgesForNode,
  detectContentIndent,
  reindentBlock,
  findClosingBraceLine,
} from './structural-ops';

export class D2Code implements D2CodeInterface {
  private lines: string[];

  private constructor(lines: string[]) {
    this.lines = lines;
  }

  /**
   * Parse D2 source code into a D2Code instance.
   * The source is stored as a mutable line array; all selectors
   * share this array so mutations are immediately reflected.
   */
  static parse(source: string): D2Code {
    return new D2Code(source.split('\n'));
  }

  /**
   * Get a selector for a node by its ID.
   * Supports simple IDs ("myNode") and dotted paths ("aws_cloud.vpc.ec2").
   *
   * If the node is not found, returns a no-op selector where
   * exists() returns false and all operations are silent no-ops.
   *
   * @example
   * d2.node("myNode").get("style.fill");
   * d2.node("aws_cloud.vpc.ec2").set("style.fill", "#EEE");
   */
  node(id: string): D2SelectorInterface {
    const range = findNodeRange(this.lines, id);
    if (!range) return D2Selector.notFound(this.lines);
    return new D2Selector(this.lines, range.startLine, range.endLine);
  }

  /**
   * Get a selector for an edge by its pattern string.
   * Supports all D2 arrow types: ->, <-, <->, --, -->, <--.
   *
   * @example
   * d2.edge("a -> b").set("label", "uses");
   * d2.edge("a -> b").set("style.stroke", "#333");
   */
  edge(id: string): D2SelectorInterface {
    const range = findEdgeRange(this.lines, id);
    if (!range) return D2Selector.notFound(this.lines);
    return new D2Selector(this.lines, range.startLine, range.endLine);
  }

  /**
   * Get a selector for a known line range.
   * This bridges to the existing widget panel flow where
   * useD2ElementParser already provides { startLine, endLine }.
   *
   * @example
   * const sel = d2.at(blockInfo.startLine, blockInfo.endLine);
   * sel.get("style.fill");
   * sel.set("style.fill", "#FF0000");
   */
  at(startLine: number, endLine: number): D2SelectorInterface {
    return new D2Selector(this.lines, startLine, endLine);
  }

  /**
   * Replace color/style values across the entire document.
   * Only targets style properties (style.fill, style.stroke, etc.)
   * to avoid accidentally replacing hex values in URLs or labels.
   *
   * This is the core operation for Phase 4 color theme re-application.
   *
   * @example
   * d2.replaceValues({
   *   "#1E3A5F": "#FF0000",
   *   "#60A5FA": "#BB3333",
   * });
   */
  replaceValues(replacements: Record<string, string>): void {
    replaceStyleValues(this.lines, replacements);
  }

  // ─── Structural operations ───────────────────────────────────────────────

  /**
   * Delete a node and every edge that references it (as source, target, or
   * any child node inside it).
   *
   * All ranges are deleted in reverse-line order so earlier deletions do not
   * shift the indices of later ones.
   *
   * Returns true if the node was found and deleted, false if not found.
   *
   * @example
   * d2.deleteNode("server");
   * d2.deleteNode("aws_cloud.vpc");  // also removes aws_cloud.vpc.ec2 edges
   */
  deleteNode(id: string): boolean {
    const nodeRange = findNodeRange(this.lines, id);
    if (!nodeRange) return false;

    const edgeRanges = findAllEdgeRangesForNode(this.lines, id);

    // Combine all ranges, sort by startLine descending, delete in that order.
    const allRanges = [nodeRange, ...edgeRanges];
    allRanges.sort((a, b) => b.startLine - a.startLine);

    // Deduplicate overlapping/identical ranges (edge inside node block etc.)
    const deduped: typeof allRanges = [];
    for (const range of allRanges) {
      if (deduped.length === 0 || range.endLine < deduped[deduped.length - 1].startLine) {
        deduped.push(range);
      }
    }

    for (const range of deduped) {
      deleteRange(this.lines, range.startLine, range.endLine);
    }

    return true;
  }

  /**
   * Delete a node and all its edges, then reconnect flows: for each edge
   * that pointed TO this node and each edge that pointed FROM this node,
   * add a new edge from the source of the incoming edge to the target of
   * the outgoing edge (so Process -> Decision -> End becomes Process -> End).
   * Skips self-loops and duplicate reconnections.
   */
  deleteNodeAndReconnect(id: string): boolean {
    const { incoming, outgoing } = findAllEdgesForNode(this.lines, id);
    const deleted = this.deleteNode(id);
    if (!deleted) return false;

    const added = new Set<string>();
    for (const inc of incoming) {
      for (const out of outgoing) {
        const source = inc.source;
        const target = out.target;
        if (source === target || source === id || target === id) continue;
        const key = `${source}->${target}`;
        if (added.has(key)) continue;
        added.add(key);
        this.addEdge(source, target, { label: out.label ?? undefined });
      }
    }
    return true;
  }

  /**
   * Delete a single edge by its pattern string (e.g., "a -> b").
   * Use `occurrence` to target the nth matching edge (1-based, default 1).
   *
   * Returns true if the edge was found and deleted, false if not found.
   *
   * @example
   * d2.deleteEdge("server -> database");
   * d2.deleteEdge("a -> b", 2);  // delete the second "a -> b"
   */
  deleteEdge(id: string, occurrence: number = 1): boolean {
    const range = findEdgeRange(this.lines, id, occurrence);
    if (!range) return false;
    deleteRange(this.lines, range.startLine, range.endLine);
    return true;
  }

  /**
   * Delete the block of lines in the given range (inclusive).
   * Use for composite edge IDs when blockInfo (startLine, endLine) is known.
   * Returns true if the range was valid and deleted.
   */
  deleteAtRange(startLine: number, endLine: number): boolean {
    if (startLine < 0 || endLine < startLine || startLine >= this.lines.length) return false;
    const safeEnd = Math.min(endLine, this.lines.length - 1);
    deleteRange(this.lines, startLine, safeEnd);
    return true;
  }

  /**
   * Add a new node declaration to the document.
   *
   * If `parentId` is provided the node is inserted inside the parent
   * container's block (just before its closing `}`).  Otherwise it is
   * appended at the end of the document.
   *
   * `id` is always the local identifier as it will appear in the D2 source
   * (i.e. the last path segment, not the full dotted path).
   *
   * @example
   * d2.addNode("lambda");
   * d2.addNode("lambda", { label: "Lambda Function" });
   * d2.addNode("lambda", { label: "Lambda", parentId: "aws_cloud.vpc" });
   */
  addNode(id: string, options?: { label?: string; parentId?: string }): void {
    const { label, parentId } = options ?? {};

    // D2 requires labels with spaces or quote characters to be quoted to avoid syntax errors
    const declaration = label
      ? (label.includes(' ') || label.includes('"') || label.includes("'") ? `${id}: "${label.replace(/"/g, '\\"')}"` : `${id}: ${label}`)
      : id;

    if (parentId) {
      const parentRange = findNodeRange(this.lines, parentId);
      if (!parentRange) {
        // Parent not found — fall through to appending at document end
      } else {
        const closingLine = findClosingBraceLine(this.lines, parentRange.startLine, parentRange.endLine);

        if (closingLine !== -1) {
          const indent = detectContentIndent(this.lines, parentRange.startLine, parentRange.endLine);
          insertLines(this.lines, closingLine, [`${indent}${declaration}`]);
          return;
        }

        // Parent exists but has no block yet — expand to block form then insert
        const parentLine = this.lines[parentRange.startLine];
        const parentIndent = parentLine?.match(/^(\s*)/)?.[1] ?? '';
        const contentIndent = parentIndent + '  ';
        const trimmedParent = parentLine?.trimEnd() ?? '';
        const expanded = [
          `${trimmedParent} {`,
          `${contentIndent}${declaration}`,
          `${parentIndent}}`,
        ];
        this.lines.splice(parentRange.startLine, 1, ...expanded);
        return;
      }
    }

    // Append at document end (skip trailing blank lines)
    const newLine = declaration;
    if (this.lines[this.lines.length - 1]?.trim() === '') {
      insertLines(this.lines, this.lines.length - 1, [newLine]);
    } else {
      this.lines.push(newLine);
    }
  }

  /**
   * Add a new edge (connection) between two nodes.
   *
   * Appends the edge declaration at the end of the document.  An optional
   * connection type (default `->`) and label can be supplied.
   *
   * @example
   * d2.addEdge("server", "database");
   * d2.addEdge("client", "server", { type: "<->", label: "REST" });
   */
  addEdge(source: string, target: string, options?: { type?: string; label?: string }): void {
    const { type = '->', label } = options ?? {};
    const edgePart = `${source} ${type} ${target}`;
    const declaration = label ? `${edgePart}: "${label}"` : edgePart;

    if (this.lines[this.lines.length - 1]?.trim() === '') {
      insertLines(this.lines, this.lines.length - 1, [declaration]);
    } else {
      this.lines.push(declaration);
    }
  }

  /**
   * Move a node to a new parent container (or to the top level).
   *
   * `nodeId` is the full dotted path of the node to move
   * (e.g. `"aws_cloud.vpc.ec2"`).
   *
   * `newParentId` is the full path of the destination container, or `null`
   * to move the node to the top level.
   *
   * The node's lines are extracted, re-indented to match the destination,
   * and inserted just before the new parent's closing `}`.  Any associated
   * edge declarations are NOT moved — only the node block itself.
   *
   * Returns true if the move succeeded, false if either node was not found.
   *
   * @example
   * d2.reparentNode("aws_cloud.vpc.ec2", "aws_cloud");  // move up one level
   * d2.reparentNode("aws_cloud.vpc.ec2", null);         // move to top level
   * d2.reparentNode("lambda", "aws_cloud.vpc");         // move into container
   */
  reparentNode(nodeId: string, newParentId: string | null): boolean {
    const nodeRange = findNodeRange(this.lines, nodeId);
    if (!nodeRange) return false;

    if (newParentId !== null) {
      const parentRange = findNodeRange(this.lines, newParentId);
      if (!parentRange) return false;
    }

    // Extract the node lines before we start mutating.
    const extractedLines = this.lines.slice(nodeRange.startLine, nodeRange.endLine + 1);

    // Delete the node from its current location.
    deleteRange(this.lines, nodeRange.startLine, nodeRange.endLine);

    // Determine the target indent and insertion position.
    if (newParentId === null) {
      // Moving to top level → no indentation.
      const reindented = reindentBlock(extractedLines, '');
      // Append before the last blank line (or at the very end).
      const insertAt =
        this.lines[this.lines.length - 1]?.trim() === '' ? this.lines.length - 1 : this.lines.length;
      insertLines(this.lines, insertAt, reindented);
    } else {
      // After the deletion the parent's range may have shifted — re-locate it.
      const newParentRange = findNodeRange(this.lines, newParentId);
      if (!newParentRange) {
        // Parent disappeared (shouldn't happen, but roll back gracefully by
        // re-inserting at the original position).
        insertLines(this.lines, nodeRange.startLine, extractedLines);
        return false;
      }

      const closingLine = findClosingBraceLine(this.lines, newParentRange.startLine, newParentRange.endLine);

      if (closingLine !== -1) {
        const targetIndent = detectContentIndent(this.lines, newParentRange.startLine, newParentRange.endLine);
        const reindented = reindentBlock(extractedLines, targetIndent);
        insertLines(this.lines, closingLine, reindented);
      } else {
        // Parent has no block yet — expand it.
        const parentLine = this.lines[newParentRange.startLine];
        const parentIndent = parentLine?.match(/^(\s*)/)?.[1] ?? '';
        const contentIndent = parentIndent + '  ';
        const reindented = reindentBlock(extractedLines, contentIndent);
        const expanded = [
          `${parentLine?.trimEnd()} {`,
          ...reindented,
          `${parentIndent}}`,
        ];
        this.lines.splice(newParentRange.startLine, 1, ...expanded);
      }
    }

    return true;
  }

  /**
   * Serialize the (possibly modified) document back to a string.
   * Only lines that were explicitly modified will differ from the original.
   */
  toString(): string {
    return this.lines.join('\n');
  }
}
