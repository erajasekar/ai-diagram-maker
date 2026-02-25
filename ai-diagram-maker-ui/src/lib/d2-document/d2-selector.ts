/**
 * D2Selector: provides get/set/remove operations on a D2 element
 * within a known line range of the shared line array.
 *
 * Created by D2Code.node(), D2Code.edge(), or D2Code.at().
 * All selectors share the same underlying line array, so mutations
 * are immediately visible to other selectors and to D2Code.toString().
 */

import type { D2SelectorInterface, LineRange } from './types';
import {
  getProperty as propGet,
  setProperty as propSet,
  removeProperty as propRemove,
} from './property-ops';

export class D2Selector implements D2SelectorInterface {
  private lines: string[];
  private startLine: number;
  private endLine: number;
  private found: boolean;

  constructor(lines: string[], startLine: number, endLine: number, found: boolean = true) {
    this.lines = lines;
    this.startLine = startLine;
    this.endLine = endLine;
    this.found = found;
  }

  /**
   * Returns true if the selector resolved to an actual element in the source.
   * A selector created via d2.at() is always considered found.
   * A selector from d2.node("nonexistent") returns found=false.
   */
  exists(): boolean {
    return this.found;
  }

  getRange(): LineRange {
    return { startLine: this.startLine, endLine: this.endLine };
  }

  /**
   * Read a property value from this element's block.
   *
   * @example
   * selector.get("style.fill")   // "#1E3A5F"
   * selector.get("icon")         // "https://..."
   * selector.get("label")        // "My Node"
   * selector.get("shape")        // "rectangle"
   */
  get(property: string): string | null {
    if (!this.found) return null;

    // For label, also check inline label on the declaration line
    const value = propGet(this.lines, this.startLine, this.endLine, property);
    if (value !== null) return value;

    if (property === 'label') {
      return this.extractInlineLabel();
    }

    return null;
  }

  /**
   * Set a property value on this element.
   * If the property already exists, its value is replaced.
   * If it doesn't exist, a new line is inserted inside the block.
   * If there's no block, the declaration is expanded into one.
   *
   * @example
   * selector.set("style.fill", "#FF0000")
   * selector.set("icon", "https://icons.com/aws.svg")
   * selector.set("label", "New Label")
   */
  set(property: string, value: string): void {
    if (!this.found) return;
    const delta = propSet(this.lines, this.startLine, this.endLine, property, value);
    this.endLine += delta;
  }

  /**
   * Remove a property from this element.
   *
   * @example
   * selector.remove("icon")
   * selector.remove("style.fill")
   */
  remove(property: string): void {
    if (!this.found) return;
    const delta = propRemove(this.lines, this.startLine, this.endLine, property);
    this.endLine += delta;
  }

  /**
   * Try to extract an inline label from the declaration line.
   * Handles patterns like: `nodeId: My Label {` or `nodeId: My Label`
   */
  private extractInlineLabel(): string | null {
    if (this.startLine >= this.lines.length) return null;
    const line = this.lines[this.startLine].trim();

    // Match "identifier: label" or "identifier: label {"
    const match = line.match(/^[\w.\-]+:\s*(.+?)(?:\s*\{|$)/);
    if (!match) return null;

    let label = match[1].trim();
    if (!label || label === '{') return null;

    // Strip surrounding quotes
    if ((label.startsWith('"') && label.endsWith('"')) || (label.startsWith("'") && label.endsWith("'"))) {
      label = label.slice(1, -1);
    }
    return label;
  }

  /**
   * Create a "not found" sentinel selector.
   * All operations on it are no-ops, get() returns null, exists() returns false.
   */
  static notFound(lines: string[]): D2Selector {
    return new D2Selector(lines, -1, -1, false);
  }
}
