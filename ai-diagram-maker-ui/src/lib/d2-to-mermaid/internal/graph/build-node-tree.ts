import { getDirectChildNodeIds, getTopLevelNodeIds } from '@/lib/diagram-edit-utils';
import { parseNode } from '@/lib/d2-parser/parser';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import { leafId } from '../utils/id-utils';
import { PIPE_BLOCK_END_REGEX, PIPE_BLOCK_LANG_CAPTURE_REGEX } from '../shared/mermaid-regex';

function escapeHtmlText(s: string): string {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function stripOuterQuotesLoose(s: string): string {
    const t = s.trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
    return t;
}

function buildSqlTableHtmlLabel(tableName: string, fields: Array<{ name?: string; type?: string }>): string {
    const title = `<b>${escapeHtmlText(tableName)}</b>`;
    const rows: string[] = [];

    for (const f of fields) {
        const k = (f.name ?? '').trim();
        if (!k) continue;
        const vRaw = f.type ?? '';
        const v = escapeHtmlText(stripOuterQuotesLoose(vRaw));
        rows.push(`${escapeHtmlText(k)}: ${v}`);
    }

    if (rows.length === 0) return title;
    return `${title}<br/>──────────────<br/>${rows.join('<br/>')}`;
}

function extractPipeBlockContentFromDocument(allLines: string[], startLineIndex: number): { lang: string; content: string } | null {
    const startLine = allLines[startLineIndex] ?? '';
    const m = startLine.trim().match(PIPE_BLOCK_LANG_CAPTURE_REGEX);
    if (!m) return null;
    const lang = m[1] ?? '';

    const contentLines: string[] = [];
    for (let i = startLineIndex + 1; i < allLines.length; i++) {
        const line = allLines[i] ?? '';
        if (PIPE_BLOCK_END_REGEX.test(line.trim())) break;
        contentLines.push(line);
    }

    const nonEmpty = contentLines.filter((l) => l.trim().length > 0);
    const minIndent = nonEmpty.length
        ? Math.min(...nonEmpty.map((l) => (l.match(/^\s*/) ?? [''])[0].length))
        : 0;
    const normalized = contentLines.map((l) => l.slice(minIndent));
    return { lang, content: normalized.join('\n').trim() };
}

function summarizeInlineObjectLike(content: string): string | null {
    // Handles a common pattern used in your D2 sample:
    //   voice: { inbound_keywords: X, pronunciation_dict: Y, additional_configs: Z }
    const line = content.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0);
    if (!line) return null;

    const m = line.match(/^([A-Za-z_][\w-]*)\s*:\s*\{\s*(.*?)\s*\}\s*$/);
    if (!m) return null;
    const rootKey = m[1];
    const inner = m[2] ?? '';
    const keys = inner
        .split(',')
        .map((part) => part.trim())
        .map((part) => part.split(':')[0]?.trim())
        .filter((k): k is string => !!k);
    if (keys.length === 0) return null;
    return `${rootKey}:\n- ${keys.join('\n- ')}`;
}

export interface NodeMeta {
    fullId: string;
    label: string;
    shape: string;
    parentFullId: string | null;
    depth: number;
    isContainer: boolean;
    style: { fill?: string; stroke?: string; fontColor?: string };
}

function isIconOnlyTemplateBlock(elementLines: string[]): boolean {
    // Treat blocks like:
    //   foo: {
    //     icon: "..."
    //     style.fill: "..."   # optional
    //   }
    // as "template" blocks used to attach icon metadata, not as actual diagram nodes.
    // We only consider them templates when the block contains *only* icon/style/comment/blank lines.
    let sawIcon = false;
    const inner = elementLines.slice(1, Math.max(1, elementLines.length - 1));

    for (const raw of inner) {
        const t = raw.trim();
        if (!t) continue;
        if (t.startsWith('#') || t.startsWith('//')) continue;
        if (t.startsWith('icon:')) {
            sawIcon = true;
            continue;
        }
        if (t.startsWith('style.')) continue;

        // Anything else (shape/label/near/nested nodes/etc.) means this is a real node.
        return false;
    }

    return sawIcon;
}

export function buildNodeTree(d2Code: string, diagramType: string | undefined, lines: string[]): {
    nodeTree: Map<string, NodeMeta>;
    containersFull: Set<string>;
    childrenOfFull: Map<string, string[]>;
    sqlTableRootFullIds: string[];
    classRootFullIds: string[];
    topLevelDiagramIds: string[];
    iconTemplateCandidateFullIds: string[];
} {
    const nodeTree = new Map<string, NodeMeta>();
    const containersFull = new Set<string>();
    const childrenOfFull = new Map<string, string[]>();

    const iconOnlyCandidates = new Set<string>();

    const parseNodeMeta = (fullId: string, parentFullId: string | null, depth: number) => {
        const rawChildren = getDirectChildNodeIds(d2Code, fullId);
        childrenOfFull.set(fullId, rawChildren);

        const fallbackLeaf = leafId(fullId);
        let label = fallbackLeaf;
        let shape = 'rectangle';
        let style: { fill?: string; stroke?: string; fontColor?: string } = {};
        let sqlFields: Array<{ name?: string; type?: string }> = [];

        const range = findNodeRange(lines, fullId);
        if (range) {
            const elementLines = lines.slice(range.startLine, range.endLine + 1);
            const elementCode = elementLines.join('\n');
            const parsed = parseNode(elementCode, 0, elementLines.length - 1, fullId, diagramType);
            if (parsed && parsed.type === 'node') {
                if ('name' in parsed.data || 'source' in parsed.data || 'content' in parsed.data) {
                    // Defensive narrowing: D2Element.data is a union without type correlation.
                } else {
                    const node = parsed.data as any;
                    label = node.markdownContent ?? node.label ?? fallbackLeaf;
                    shape = node.shape ?? 'rectangle';

                    // Icon-only template candidates (typically used by AI as a "definition" block)
                    // should not become standalone Mermaid nodes.
                    const hasIcon = typeof node.icon === 'string' && node.icon.trim().length > 0;
                    const hasExplicitLabel = node.labelExplicit === true;
                    const hasMarkdownLabel = typeof node.markdownContent === 'string' && node.markdownContent.trim().length > 0;
                    const hasExplicitShape = typeof node.shape === 'string' && node.shape.trim().length > 0;
                    const hasChildren = rawChildren.length > 0;
                    if (
                        parentFullId === null &&
                        hasIcon &&
                        !hasExplicitLabel &&
                        !hasMarkdownLabel &&
                        !hasExplicitShape &&
                        !hasChildren &&
                        isIconOnlyTemplateBlock(elementLines)
                    ) {
                        iconOnlyCandidates.add(fullId);
                    }

                    if (node.style?.fill || node.style?.stroke || node.style?.['font-color']) {
                        style = {
                            fill: typeof node.style.fill === 'string' ? node.style.fill : undefined,
                            stroke: typeof node.style.stroke === 'string' ? node.style.stroke : undefined,
                            fontColor: typeof node.style['font-color'] === 'string' ? node.style['font-color'] : undefined,
                        };
                    }
                    if (Array.isArray(node.fields)) {
                        sqlFields = node.fields as Array<{ name?: string; type?: string }>;
                    }
                }
            }

            // If this node is defined via a D2 pipe block (e.g. `astContent: |json ... |`),
            // the parser often leaves `label` as `|json`. Extract the actual block content
            // so Mermaid output matches the intended diagram.
            if (typeof label === 'string' && /^\|[A-Za-z][\w-]*$/.test(label.trim())) {
                const extracted = extractPipeBlockContentFromDocument(lines, range.startLine);
                if (extracted?.content) {
                    const summarized = summarizeInlineObjectLike(extracted.content);
                    label = summarized ?? extracted.content;
                    shape = shape ?? 'rectangle';
                }
            }
        }

        const isSqlTable = shape === 'sql_table';
        const childrenForWalk = isSqlTable ? [] : rawChildren;
        const isContainer = !isSqlTable && rawChildren.length > 0;
        if (isContainer) containersFull.add(fullId);

        if (isSqlTable) {
            // Render `sql_table` nodes as square/rectangular “tables” (not Mermaid cylinders).
            // Use HTML labels to preserve underscores (Mermaid markdown can eat `_`).
            label = buildSqlTableHtmlLabel(fallbackLeaf, sqlFields);
        }

        nodeTree.set(fullId, { fullId, label, shape, parentFullId, depth, isContainer, style });
        return { childrenForWalk };
    };

    const visited = new Set<string>();
    const walk = (fullId: string, parentFullId: string | null, depth: number) => {
        if (visited.has(fullId)) return;
        visited.add(fullId);
        const { childrenForWalk } = parseNodeMeta(fullId, parentFullId, depth);
        for (const childFull of childrenForWalk) walk(childFull, fullId, depth + 1);
    };

    const TOP_LEVEL_EXCLUDE = new Set(['title', 'direction']);
    const sqlTableRootFullIds: string[] = [];
    const classRootFullIds: string[] = [];
    const topLevelDiagramIds: string[] = [];

    for (const { id } of getTopLevelNodeIds(d2Code)) {
        if (TOP_LEVEL_EXCLUDE.has(id)) continue;
        topLevelDiagramIds.push(id);
        walk(id, null, 0);
    }
    for (const { id } of getTopLevelNodeIds(d2Code)) {
        if (TOP_LEVEL_EXCLUDE.has(id)) continue;
        const meta = nodeTree.get(id);
        if (meta?.shape === 'sql_table') sqlTableRootFullIds.push(id);
        if (meta?.shape === 'class') classRootFullIds.push(id);
    }

    // Only treat icon-only candidates as "templates" if there is another node in the tree
    // sharing the same leaf id. This avoids removing legitimate standalone nodes that only
    // happen to use `icon:` and rely on the default label.
    const leafCounts = new Map<string, number>();
    for (const fullId of nodeTree.keys()) {
        const leaf = leafId(fullId);
        leafCounts.set(leaf, (leafCounts.get(leaf) ?? 0) + 1);
    }
    const iconTemplateCandidateFullIds = [...iconOnlyCandidates].filter((fullId) => (leafCounts.get(leafId(fullId)) ?? 0) > 1);

    return {
        nodeTree,
        containersFull,
        childrenOfFull,
        sqlTableRootFullIds,
        classRootFullIds,
        topLevelDiagramIds,
        iconTemplateCandidateFullIds,
    };
}
