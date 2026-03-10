export interface LineRange {
  startLine: number;
  endLine: number;
}

/** Edge reference used when scanning for edges that reference a node (e.g. for delete/reparent) */
export interface EdgeForNode {
  source: string;
  target: string;
  label: string | null;
}

export interface D2SelectorInterface {
  get(property: string): string | null;
  set(property: string, value: string): void;
  remove(property: string): void;
  exists(): boolean;
  getRange(): LineRange;
}

export interface AddNodeOptions {
  /** Optional display label for the new node. */
  label?: string;
  /** Full dotted path of the parent container. When omitted the node is added at the top level. */
  parentId?: string;
}

export interface AddEdgeOptions {
  /** Arrow type to use. Defaults to `"->"`. */
  type?: string;
  /** Optional edge label. */
  label?: string;
}

export interface D2CodeInterface {
  node(id: string): D2SelectorInterface;
  edge(id: string): D2SelectorInterface;
  at(startLine: number, endLine: number): D2SelectorInterface;
  replaceValues(replacements: Record<string, string>): void;

  // ── Structural operations ──────────────────────────────────────────────────

  /**
   * Delete a node and all edges that reference it (including references to
   * child nodes inside it).  Returns true if the node was found.
   */
  deleteNode(id: string): boolean;

  /**
   * Delete a node and reconnect flows: add edges from each incoming source
   * to each outgoing target (e.g. Process -> Decision -> End becomes Process -> End).
   */
  deleteNodeAndReconnect(id: string): boolean;

  /**
   * Delete a single edge by its pattern string (e.g. `"a -> b"`).
   * `occurrence` (1-based) selects which match to remove when there are
   * multiple identical edges.  Returns true if the edge was found.
   */
  deleteEdge(id: string, occurrence?: number): boolean;

  /**
   * Delete the block of lines in the given range (inclusive).
   * Use for composite edge IDs when blockInfo (startLine, endLine) is known.
   * Returns true if the range was valid and deleted.
   */
  deleteAtRange(startLine: number, endLine: number): boolean;

  /**
   * Append a new node declaration.  When `options.parentId` is given the
   * node is inserted inside that container's block.
   */
  addNode(id: string, options?: AddNodeOptions): void;

  /**
   * Append a new edge declaration between two nodes.
   */
  addEdge(source: string, target: string, options?: AddEdgeOptions): void;

  /**
   * Move an existing node to a different parent container.
   * Pass `newParentId = null` to move to the top level.
   * Returns true if the move succeeded.
   */
  reparentNode(nodeId: string, newParentId: string | null): boolean;

  toString(): string;
}
