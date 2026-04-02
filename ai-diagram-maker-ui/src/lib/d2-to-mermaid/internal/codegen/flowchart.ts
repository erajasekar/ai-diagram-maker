import type { IRContainer, IRNode } from '../types';
import { mermaidEdgeOp } from '../utils/direction-utils';
import {
    escapeContainerLabelForMermaid,
    escapeEdgeLabelForMermaid,
    escapeLabelForMermaid,
    escapeTitleForComment,
} from '../utils/escape-utils';
import { pickReadableTextColor } from '../utils/color-utils';
import { emitNodeLine } from '../utils/shape-utils';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';

function splitAiStyleTitle(title: string): { commentTitle: string; titleNodeLabel: string } {
    const t = title.trim();
    // Prefer em dash split when available: "A — B" -> comment "A", node label "A\nB".
    const parts = t.split('—').map((x) => x.trim()).filter(Boolean);
    if (parts.length >= 2) {
        const main = parts[0]!;
        const sub = parts.slice(1).join(' — ');
        return { commentTitle: main, titleNodeLabel: `${main}\n${sub}` };
    }
    return { commentTitle: t, titleNodeLabel: t };
}

function isBareMermaidEdgeLabel(label: string): boolean {
    // Safe subset for unquoted Mermaid edge labels.
    // Examples: 1, 1:N, ok, v2, HTTP, GET:/foo
    return /^[A-Za-z0-9_.:/:-]+$/.test(label);
}

export function codegenMermaidFlowchart(graph: MermaidIrGraph): { mermaid: string; warnings: string[] } {
    const { direction, title, nodes, containers, edges, topLevelDiagramIds } = graph;
    const warnings = [...graph.warnings];

    const declared = new Set<string>();
    const lines: string[] = [];

    const titleFmt = title ? splitAiStyleTitle(title) : null;
    if (titleFmt) lines.push(`%% ${escapeTitleForComment(titleFmt.commentTitle)}`);
    lines.push(`flowchart ${direction}`);
    lines.push('');

    const indent = '    ';
    const containerIdSet = new Set(containers.map((c) => c.id));
    const nodesById = new Map(nodes.map((n) => [n.id, n] as const));

    // Optional readability: alias ROOT container IDs to uppercase (AI-style).
    // Keep nested containers and node IDs unchanged.
    const containerAlias = new Map<string, string>();
    const takenIds = new Set<string>([...containerIdSet, ...nodesById.keys(), 'Title']);

    const GENERIC_TAIL_WORDS = new Set(
        [
            'definition',
            'body',
            'layer',
            'core',
            'service',
            'server',
            'client',
            'clients',
            'type',
            'function',
            'module',
            'system',
            'architecture',
        ].map((s) => s.toLowerCase()),
    );

    const suggestRootAliasFromLabel = (label: string): string | null => {
        const clean = label
            .replace(/\r?\n/g, ' ')
            .replace(/[`*"]+/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!clean) return null;

        const tokens = clean
            .split(/\s+/)
            .map((t) => t.replace(/[^A-Za-z0-9]/g, ''))
            .filter(Boolean);
        if (tokens.length === 0) return null;

        // Pick a meaningful tail token, skipping generic suffix words.
        for (let i = tokens.length - 1; i >= 0; i--) {
            const tok = tokens[i]!;
            if (!tok) continue;
            if (GENERIC_TAIL_WORDS.has(tok.toLowerCase())) continue;
            if (tok.length >= 3) return tok.toUpperCase();
        }

        // Fallback to first token.
        return tokens[0]!.toUpperCase();
    };

    for (const c of containers) {
        if (c.parent !== null) continue;

        const fromLabel = suggestRootAliasFromLabel(c.label);
        if (fromLabel && fromLabel !== c.id && !takenIds.has(fromLabel)) {
            containerAlias.set(c.id, fromLabel);
            takenIds.add(fromLabel);
            continue;
        }

        const upper = c.id.toUpperCase();
        if (upper !== c.id && !takenIds.has(upper)) {
            containerAlias.set(c.id, upper);
            takenIds.add(upper);
        }
    }

    const aliasId = (id: string): string => containerAlias.get(id) ?? id;

    const edgeKey = (e: (typeof edges)[number]): string => `${e.from}|${e.direction}|${e.to}|${e.label ?? ''}`;
    const emittedEdges = new Set<string>();

    if (titleFmt) {
        // Match common AI-generated Mermaid style by including an explicit Title node.
        // Keep it disconnected; it's purely for display.
        lines.push(`${indent}%% Title`);
        lines.push(`${indent}Title["${escapeLabelForMermaid(titleFmt.titleNodeLabel)}"]`);
        lines.push('');
        declared.add('Title');
    }

    const EMIT_COLOR_STYLES = true;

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
            const color = norm(node.style?.fontColor) ?? (fill ? pickReadableTextColor(fill) : undefined);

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

    lines.push('');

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

    for (const e of edges) {
        const from = aliasId(e.from);
        const to = aliasId(e.to);
        if (!declared.has(from) || !declared.has(to)) {
            warnings.push(`Edge uses undeclared node id(s): ${e.from} -> ${e.to}`);
        }
    }

    return { mermaid: lines.join('\n'), warnings };
}
