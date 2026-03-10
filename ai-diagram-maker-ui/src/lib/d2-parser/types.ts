import type { D2ConnectionType } from './constants';

export type D2ElementType = 'field' | 'node' | 'edge' | 'markdown' | 'unknown';

export interface D2Position {
    line: number;
    column: number;
}

export interface D2Range {
    start: D2Position;
    end: D2Position;
}

export interface D2Style {
    fill?: string;
    stroke?: string;
    'stroke-width'?: number | string;
    'stroke-dash'?: number | string;
    opacity?: number | string;
    'font-size'?: number | string;
    'font-color'?: string;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    [key: string]: string | number | boolean | undefined;
}

export interface D2Field {
    name: string;
    type?: string;
    constraint?: string;
    style?: D2Style;
    range: D2Range;
}

export interface D2Node {
    id: string;
    label?: string;
    labelExplicit?: boolean;
    shape?: string;
    icon?: string;
    style?: D2Style;
    fields?: D2Field[];
    near?: string;
    range: D2Range;
    // Layer diagram specific properties
    isLayerNode?: boolean;
    innerShape?: string;
    innerId?: string;
    innerStyle?: D2Style;
    nestedChildren?: D2Node[];
    /** Multiline content for label: |md ... | blocks */
    markdownContent?: string;
    /** When set, node label is a code block (e.g. label: |go ... |); content is in markdownContent */
    codeBlockLanguage?: string;
}

export interface D2Connection {
    source: string;
    target: string;
    label?: string;
    style?: D2Style;
    connectionType: D2ConnectionType;
    range: D2Range;
}

export interface D2MarkdownBlock {
    id: string;
    content: string;
    near?: string;
    style?: D2Style;
    range: D2Range;
}

export interface D2Element {
    type: D2ElementType;
    id: string;
    range: D2Range;
    data: D2Field | D2Node | D2Connection | D2MarkdownBlock;
}

export interface D2ParseResult {
    element: D2Element | null;
    error?: string;
}
