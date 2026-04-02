import type { IRContainer, IRNode } from '../types';
import { mermaidEdgeOp } from '../utils/direction-utils';
import {
    escapeContainerLabelForMermaid,
    escapeEdgeLabelForMermaid,
    escapeLabelForMermaid,
} from '../utils/escape-utils';
import { pickReadableTextColor } from '../utils/color-utils';
import { emitNodeLine } from '../utils/shape-utils';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';
import { MERMAID_INDENT } from '../shared/mermaid-constants';
import { BARE_MERMAID_EDGE_LABEL_REGEX } from '../shared/mermaid-regex';

function isBareMermaidEdgeLabel(label: string): boolean {
    // Safe subset for unquoted Mermaid edge labels.
    // Examples: 1, 1:N, ok, v2, HTTP, GET:/foo
    return BARE_MERMAID_EDGE_LABEL_REGEX.test(label);
}

export function codegenMermaidFlowchart(graph: MermaidIrGraph): { mermaid: string; warnings: string[] } {
    const { direction, title, nodes, containers, edges, topLevelDiagramIds } = graph;
    const warnings = [...graph.warnings];

    const declared = new Set<string>();
    const lines: string[] = [];

    lines.push(`flowchart ${direction}`);
    lines.push('');

    const indent = MERMAID_INDENT;
    const containerIdSet = new Set(containers.map((c) => c.id));
    const nodesById = new Map(nodes.map((n) => [n.id, n] as const));

    // Title (approximation): render as a subgraph so Mermaid displays it like a header.
    if (title && title.trim().length > 0) {
        const safe = escapeLabelForMermaid(title);
        lines.push(`${indent}%% Title (approximation)`);
        lines.push(`${indent}subgraph TITLE["${safe}"]`);
        lines.push(`${indent}end`);
        lines.push('');
    }

    const aliasId = (id: string): string => id;

    const edgeKey = (e: (typeof edges)[number]): string => `${e.from}|${e.direction}|${e.to}|${e.label ?? ''}`;
    const emittedEdges = new Set<string>();

    const EMIT_COLOR_STYLES = true;

    const shouldEmitNodeShape = (node: IRNode): boolean => !node.isContainer;

    const emitNodeShape = (node: IRNode, lineIndent: string = indent) => {
        if (declared.has(node.id)) return;
        if (!shouldEmitNodeShape(node)) return;
        // Keep output simple (AI-style): plain text labels, no HTML formatting.
        // Preserve shape mapping, but emitNodeLine handles escaping + \n.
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
        const containerOutId = aliasId(container.id);
        lines.push(`${baseIndent}subgraph ${containerOutId}["${containerLabel}"]`);
        // Treat containers as declared so edges can target the subgraph ID directly.
        declared.add(containerOutId);
        const inner = baseIndent + indent;

        // Match common Mermaid style: specify direction inside subgraphs.
        lines.push(`${inner}direction TB`);
        lines.push('');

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

        // Emit edges between *direct* child nodes inside this subgraph (AI-style).
        // Keep it simple and deterministic: only edges where both endpoints are direct children.
        const directChildren = new Set(container.children);
        for (const e of edges) {
            if (!directChildren.has(e.from) || !directChildren.has(e.to)) continue;
            const key = edgeKey(e);
            if (emittedEdges.has(key)) continue;
            const op = mermaidEdgeOp(e.direction);
            const from = aliasId(e.from);
            const to = aliasId(e.to);
            if (e.label) {
                const lbl = escapeEdgeLabelForMermaid(e.label);
                if (isBareMermaidEdgeLabel(lbl)) {
                    lines.push(`${inner}${from} ${op}|${lbl}| ${to}`);
                } else {
                    lines.push(`${inner}${from} ${op}|"${lbl}"| ${to}`);
                }
            } else {
                lines.push(`${inner}${from} ${op} ${to}`);
            }
            emittedEdges.add(key);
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

    for (const e of edges) {
        const key = edgeKey(e);
        if (emittedEdges.has(key)) continue;
        const op = mermaidEdgeOp(e.direction);
        const from = aliasId(e.from);
        const to = aliasId(e.to);
        if (e.label) {
            const lbl = escapeEdgeLabelForMermaid(e.label);
            if (isBareMermaidEdgeLabel(lbl)) {
                lines.push(`${indent}${from} ${op}|${lbl}| ${to}`);
            } else {
                lines.push(`${indent}${from} ${op}|"${lbl}"| ${to}`);
            }
        } else {
            lines.push(`${indent}${from} ${op} ${to}`);
        }
    }

    if (EMIT_COLOR_STYLES) {
        const norm = (v: string | undefined): string | undefined => {
            if (!v) return undefined;
            const t = v.trim();
            if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
            return t;
        };

        const styleLines: string[] = [];
        for (const node of nodes) {
            if (!declared.has(node.id)) continue;
            if (node.isContainer) continue;
            const fill = norm(node.style?.fill);
            const stroke = norm(node.style?.stroke);
            let color = norm(node.style?.fontColor) ?? (fill ? pickReadableTextColor(fill) : undefined);
            // Match common AI output: use a softer dark text color when background is light.
            if (color === '#000000') color = '#2D3748';

            const parts: string[] = [];
            if (fill) parts.push(`fill:${fill}`);
            if (stroke) parts.push(`stroke:${stroke}`);
            if (color) parts.push(`color:${color}`);
            if (parts.length === 0) continue;

            styleLines.push(`${indent}style ${aliasId(node.id)} ${parts.join(',')}`);
        }

        if (styleLines.length > 0) {
            lines.push('');
            lines.push(`${indent}%% Styling`);
            lines.push(...styleLines);
        }
    }

    for (const e of edges) {
        const from = aliasId(e.from);
        const to = aliasId(e.to);
        if (!declared.has(from) || !declared.has(to)) {
            warnings.push(`Edge uses undeclared node id(s): ${e.from} -> ${e.to}`);
        }
    }

    return { mermaid: lines.join('\n'), warnings };
}
