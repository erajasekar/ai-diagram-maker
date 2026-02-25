export interface LineRange {
  startLine: number;
  endLine: number;
}

export interface D2SelectorInterface {
  get(property: string): string | null;
  set(property: string, value: string): void;
  remove(property: string): void;
  exists(): boolean;
  getRange(): LineRange;
}

export interface D2CodeInterface {
  node(id: string): D2SelectorInterface;
  edge(id: string): D2SelectorInterface;
  at(startLine: number, endLine: number): D2SelectorInterface;
  replaceValues(replacements: Record<string, string>): void;
  toString(): string;
}
