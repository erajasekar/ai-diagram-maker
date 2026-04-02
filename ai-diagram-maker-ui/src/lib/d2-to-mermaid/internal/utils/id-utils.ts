import {
    NON_ALPHANUMERIC_UNDERSCORE_REGEX,
    STARTS_WITH_DIGIT_REGEX,
    TRIM_EDGE_UNDERSCORES_REGEX,
    UNDERSCORE_RUN_REGEX,
} from '../shared/mermaid-regex';

function sanitizeMermaidSegment(raw: string): string {
    let s = raw
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!s) s = 'node';
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `_${s}`;
    return s;
}

export function leafId(fullId: string): string {
    return fullId.includes('.') ? fullId.split('.').pop() ?? fullId : fullId;
}

/** Fallback when a full id cannot be mapped (should not happen). */
export function hashedMermaidIdFallback(raw: string): string {
    const base = raw.replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_').replace(UNDERSCORE_RUN_REGEX, '_') || 'node';
    let hash = 5381;
    for (const c of raw) hash = (hash * 33) ^ c.charCodeAt(0);
    return `${base}_${(hash >>> 0).toString(16)}`;
}

const MERMAID_FLOWCHART_RESERVED_ID = new Set([
    'graph',
    'end',
    'subgraph',
    'flowchart',
    'direction',
    'classdef',
    'class',
    'style',
    'link',
    'click',
    'callback',
    'default',
    'none',
    'lr',
    'rl',
    'tb',
    'bt',
]);

/** Path-style id: `web_server.url_service` → `web_server_url_service`. */
function pathStyleMermaidId(fullId: string): string {
    let s = fullId
        .replace(/\./g, '_')
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!s) s = 'node';
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `_${s}`;
    if (MERMAID_FLOWCHART_RESERVED_ID.has(s.toLowerCase())) s = `${s}_n`;
    return s;
}

/**
 * Short ids when leaf is unique (`url_service`), path when not (`web_server_url_service`).
 * A single root-level `sql_table` uses `DB`.
 */
export function buildReadableMermaidIdMap(fullIds: string[], sqlTableSingletonFullId: string | null): Map<string, string> {
    const map = new Map<string, string>();
    const used = new Set<string>();

    const leafKey = (fullId: string) => sanitizeMermaidSegment(leafId(fullId));

    const byLeaf = new Map<string, string[]>();
    for (const fid of fullIds) {
        const L = leafKey(fid);
        const arr = byLeaf.get(L) ?? [];
        arr.push(fid);
        byLeaf.set(L, arr);
    }

    const reserve = (fullId: string, preferred: string) => {
        let c = preferred;
        if (MERMAID_FLOWCHART_RESERVED_ID.has(c.toLowerCase())) c = `${c}_n`;
        let h = 5381;
        for (const ch of fullId) h = (h * 33) ^ ch.charCodeAt(0);
        let n = 0;
        let tryId = c;
        while (used.has(tryId) && n < 256) {
            n++;
            tryId = `${c}_${((h + n * 7919) >>> 0).toString(16)}`;
        }
        used.add(tryId);
        map.set(fullId, tryId);
    };

    if (sqlTableSingletonFullId && fullIds.includes(sqlTableSingletonFullId)) {
        reserve(sqlTableSingletonFullId, 'DB');
    }

    const sorted = [...fullIds].sort();
    for (const fid of sorted) {
        if (map.has(fid)) continue;
        const bucket = byLeaf.get(leafKey(fid)) ?? [];
        let preferred = bucket.length === 1 ? leafKey(fid) : pathStyleMermaidId(fid);

        reserve(fid, preferred);
    }

    return map;
}
