/**
 * D2Code: the main entry point for the D2 document abstraction.
 *
 * Provides a fluent, selector-based API for reading and modifying
 * D2 source code without regex in consumer code.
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

  /**
   * Serialize the (possibly modified) document back to a string.
   * Only lines that were explicitly modified will differ from the original.
   */
  toString(): string {
    return this.lines.join('\n');
  }
}
