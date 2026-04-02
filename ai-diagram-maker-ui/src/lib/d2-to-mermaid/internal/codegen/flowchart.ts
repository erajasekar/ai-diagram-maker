import type { IRContainer, IRNode } from '../types';
import { mermaidEdgeOp } from '../utils/direction-utils';
import { escapeContainerLabelForMermaid, escapeEdgeLabelForMermaid, escapeTitleForComment } from '../utils/escape-utils';
import { pickReadableTextColor } from '../utils/color-utils';
import { emitNodeLine } from '../utils/shape-utils';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';

export function codegenMermaidFlowchart(graph: MermaidIrGraph): { mermaid: string; warnings: string[] } {
    const { direction, title, nodes, containers, edges, topLevelDiagramIds } = graph;
    const warnings = [...graph.warnings];

    const declared = new Set<string>();
    const lines: string[] = [];

    if (title) lines.push(`%% ${escapeTitleForComment(title)}`);
    lines.push(`flowchart ${direction}`);
    lines.push('');

    const indent = '    ';
    const containerIdSet = new Set(containers.map((c) => c.id));
    const nodesById = new Map(nodes.map((n) => [n.id, n] as const));

    // Optional readability: alias ROOT container IDs to uppercase (AI-style).
    // Keep nested containers and node IDs unchanged.
    const containerAlias = new Map<string, string>();
    const takenIds = new Set<string>([...containerIdSet, ...nodesById.keys(), 'Title']);
    for (const c of containers) {
        if (c.parent !== null) continue;
        const upper = c.id.toUpperCase();
        if (upper !== c.id && !takenIds.has(upper)) {
            containerAlias.set(c.id, upper);
            takenIds.add(upper);
        }
    }

    const aliasId = (id: string): string => containerAlias.get(id) ?? id;

    const edgeKey = (e: (typeof edges)[number]): string => `${e.from}|${e.direction}|${e.to}|${e.label ?? ''}`;
    const emittedEdges = new Set<string>();

    if (title) {
        // Match common AI-generated Mermaid style by including an explicit Title node.
        // Keep it disconnected; it's purely for display.
        lines.push(`${indent}%% Title`);
        lines.push(`${indent}Title["${escapeContainerLabelForMermaid(title)}"]`);
        lines.push('');
        declared.add('Title');
    }

    const EMIT_COLOR_STYLES = false;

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
        const containerOutId = aliasId(container.id);
        lines.push(`${baseIndent}subgraph ${containerOutId}["${containerLabel}"]`);
        // Treat containers as declared so edges can target the subgraph ID directly.
        declared.add(containerOutId);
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
                lines.push(`${inner}${from} ${op}|"${escapeEdgeLabelForMermaid(e.label)}"| ${to}`);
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

    if (EMIT_COLOR_STYLES) {
        const colorClassDefLines: string[] = [];
        const colorClassAssignmentLines: string[] = [];

        for (const node of nodes) {
            if (!declared.has(node.id)) continue;
            const fill = node.style?.fill;
            const stroke = node.style?.stroke;
            const color = node.style?.fontColor ?? stroke ?? (fill ? pickReadableTextColor(fill) : undefined);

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
        const key = edgeKey(e);
        if (emittedEdges.has(key)) continue;
        const op = mermaidEdgeOp(e.direction);
        const from = aliasId(e.from);
        const to = aliasId(e.to);
        if (e.label) {
            lines.push(`${indent}${from} ${op}|"${escapeEdgeLabelForMermaid(e.label)}"| ${to}`);
        } else {
            lines.push(`${indent}${from} ${op} ${to}`);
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
