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

    if (title) lines.push(`%% Title: ${escapeTitleForComment(title)}`);
    lines.push(`flowchart ${direction}`);
    lines.push('');

    const indent = '    ';
    const containerIdSet = new Set(containers.map((c) => c.id));
    const nodesById = new Map(nodes.map((n) => [n.id, n] as const));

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
        lines.push(`${baseIndent}subgraph ${container.id}["${containerLabel}"]`);
        // Treat containers as declared so edges can target the subgraph ID directly.
        declared.add(container.id);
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
        const op = mermaidEdgeOp(e.direction);
        const from = e.from;
        const to = e.to;
        if (e.label) {
            lines.push(`${indent}${from} ${op}|"${escapeEdgeLabelForMermaid(e.label)}"| ${to}`);
        } else {
            lines.push(`${indent}${from} ${op} ${to}`);
        }
    }

    for (const e of edges) {
        if (!declared.has(e.from) || !declared.has(e.to)) {
            warnings.push(`Edge uses undeclared node id(s): ${e.from} -> ${e.to}`);
        }
    }

    return { mermaid: lines.join('\n'), warnings };
}
