export type MermaidFlowDirection = 'LR' | 'RL' | 'TD' | 'BT';

export type IRNodeShape =
    | 'rectangle'
    | 'person'
    | 'cylinder'
    | 'circle'
    | 'diamond'
    | 'hexagon'
    | 'parallelogram';

export type IRDirection = '->' | '<-' | '<->' | '--';

export interface IRNode {
    id: string; // Mermaid node id
    fullId: string; // D2 full id (for nesting)
    label: string;
    shape: IRNodeShape;
    parent: string | null; // Mermaid container id (node id), null for roots
    depth: number;
    isContainer: boolean;
    style?: { fill?: string; stroke?: string; fontColor?: string };
}

export interface IREdge {
    from: string; // Mermaid node id (flowchart)
    to: string; // Mermaid node id (flowchart)
    fromFull: string; // D2 source / target (e.g. users.id)
    toFull: string;
    label: string | null;
    direction: IRDirection;
}

export interface IRContainer {
    id: string; // Mermaid container id
    fullId: string; // D2 full id
    label: string;
    parent: string | null; // Mermaid container id
    depth: number;
    children: string[]; // Mermaid node ids (direct children)
}

export interface D2ToMermaidResult {
    mermaid: string;
    warnings: string[];
}
