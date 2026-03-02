/**
 * Utility functions for D2 style.shadow (nodes) and style.animated (connections).
 * Supports global (legacy) and per-element application.
 */

import type { D2ConnectionType } from './d2-parser/constants';
import { EDGE_PATTERNS } from './d2-parser/constants';
import { detectArrowTypesInCode } from './d2-font-size-utils';
import { D2Code } from './d2-document';
import {
    REMOVE_NODE_SHADOW_REGEX,
    REMOVE_EDGE_ANIMATED_REGEX,
    NODE_SHADOW_REGEX,
    EDGE_ANIMATED_REGEX,
} from './d2-parser/parser/regex-constants';

/** Normalize -->/<-- to ->/<- for D2 edge patterns */
const NORMALIZE_ARROW: Record<string, D2ConnectionType> = {
    '-->': '->',
    '<--': '<-',
};

/** Edge pattern slices by connection type (->, <-, --, <->) */
const EDGE_PATTERNS_BY_TYPE: Record<D2ConnectionType, readonly string[]> = {
    '->': EDGE_PATTERNS.slice(0, 4),
    '--': EDGE_PATTERNS.slice(4, 8),
    '<-': EDGE_PATTERNS.slice(8, 12),
    '<->': EDGE_PATTERNS.slice(12, 16),
};

/** Regex to remove edge animated blocks for a specific arrow - matches selector containing the arrow */
function buildRemoveAnimatedForArrowRegex(arrow: string): RegExp {
    const star = '\\*(?:\\.\\*)?';
    const selectorPattern =
        arrow === '->'
            ? `\\(${star}\\s*->\\s*${star}\\)\\[\\*\\]`
            : arrow === '<-'
              ? `\\(${star}\\s*<-(?!>)\\s*${star}\\)\\[\\*\\]`
              : arrow === '<->'
                ? `\\(${star}\\s*<->\\s*${star}\\)\\[\\*\\]`
                : arrow === '--'
                  ? `\\(${star}\\s*(?<!<)--(?!>)\\s*${star}\\)\\[\\*\\]`
                  : '';
    if (!selectorPattern) return /$^/;
    return new RegExp(
        `${selectorPattern}:\\s*\\{[\\s\\S]*?style\\.animated:[\\s\\S]*?\\}\\s*`,
        'g'
    );
}

function getEdgePatternsForAnimated(d2Code: string): string[] {
    const arrowTypes = detectArrowTypesInCode(d2Code);
    const patterns: string[] = [];
    if (arrowTypes.forward) patterns.push(...EDGE_PATTERNS.slice(0, 4));
    if (arrowTypes.undirected) patterns.push(...EDGE_PATTERNS.slice(4, 8));
    if (arrowTypes.backward) patterns.push(...EDGE_PATTERNS.slice(8, 12));
    if (arrowTypes.bidirectional) patterns.push(...EDGE_PATTERNS.slice(12, 16));
    return patterns;
}

/** Extract connection type from edge id like "a -> b" or "CDN -> A" */
export function extractConnectionTypeFromEdgeId(edgeId: string): D2ConnectionType | null {
    const m = edgeId.match(/(-->|->|<--|<-|<->|--)/);
    if (!m) return null;
    const arrow = m[1];
    if (arrow === '-->' || arrow === '->') return '->';
    if (arrow === '<--' || arrow === '<-') return '<-';
    if (arrow === '<->') return '<->';
    if (arrow === '--') return '--';
    return null;
}

function cleanNodeId(nodeId: string): string {
    const idx = nodeId.indexOf('::');
    return idx !== -1 ? nodeId.substring(0, idx) : nodeId;
}

function getLocalNodeId(cleanedId: string): string {
    return cleanedId.includes('.') ? cleanedId.split('.').pop()! : cleanedId;
}

/**
 * Checks if D2 code has a node shadow rule (style.shadow: true) - global ** selector
 */
export function hasShadowInD2Code(d2Code: string): boolean {
    return NODE_SHADOW_REGEX.test(d2Code);
}

/**
 * Checks if D2 code has an edge animated rule (style.animated: true) - any edge type
 */
export function hasAnimatedInD2Code(d2Code: string): boolean {
    return EDGE_ANIMATED_REGEX.test(d2Code);
}

/**
 * Checks if a specific node has style.shadow: true
 */
export function hasShadowOnNode(d2Code: string, nodeId: string): boolean {
    const cleaned = cleanNodeId(nodeId);
    const doc = D2Code.parse(d2Code);
    let sel = doc.node(cleaned);
    if (!sel.exists()) sel = doc.node(getLocalNodeId(cleaned));
    if (!sel.exists()) return false;
    const val = sel.get('style.shadow');
    return val === 'true';
}

/**
 * Checks if a specific edge has style.animated: true (by edge id, simple "a -> b" format only)
 */
export function hasAnimatedOnEdge(d2Code: string, edgeId: string): boolean {
    const doc = D2Code.parse(d2Code);
    const sel = doc.edge(edgeId);
    if (!sel.exists()) return false;
    const val = sel.get('style.animated');
    return val === 'true';
}

/**
 * Apply or remove animated for a specific edge (e.g. "a -> b") — simple format only
 */
export function applyAnimatedToEdge(
    d2Code: string,
    edgeId: string,
    enabled: boolean
): string {
    const doc = D2Code.parse(d2Code);
    const sel = doc.edge(edgeId);
    if (!sel.exists()) return d2Code;
    if (enabled) {
        sel.set('style.animated', 'true');
    } else {
        sel.remove('style.animated');
    }
    return doc.toString();
}

/**
 * Checks if the block at the given line range has style.animated: true.
 * Use for composite edge ids (nested, occurrence, labels).
 */
export function hasAnimatedAtRange(d2Code: string, startLine: number, endLine: number): boolean {
    const doc = D2Code.parse(d2Code);
    const sel = doc.at(startLine, endLine);
    const val = sel.get('style.animated');
    return val === 'true';
}

/**
 * Apply or remove animated for the block at the given line range.
 * Use for composite edge ids (nested, occurrence, labels).
 */
export function applyAnimatedAtRange(
    d2Code: string,
    startLine: number,
    endLine: number,
    enabled: boolean
): string {
    const doc = D2Code.parse(d2Code);
    const sel = doc.at(startLine, endLine);
    if (enabled) {
        sel.set('style.animated', 'true');
    } else {
        sel.remove('style.animated');
    }
    return doc.toString();
}

/**
 * Checks if a specific connection type has style.animated: true (global rule)
 */
export function hasAnimatedOnConnectionType(
    d2Code: string,
    connectionType: D2ConnectionType
): boolean {
    const normalized = (NORMALIZE_ARROW[connectionType] ?? connectionType) as D2ConnectionType;
    const patterns = EDGE_PATTERNS_BY_TYPE[normalized];
    if (!patterns) return false;
    for (const p of patterns) {
        const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(
            `${escaped}:\\s*\\{[\\s\\S]*?style\\.animated:\\s*true`
        );
        if (re.test(d2Code)) return true;
    }
    return false;
}

/**
 * Apply or remove shadow for a specific node
 */
export function applyShadowToNode(
    d2Code: string,
    nodeId: string,
    enabled: boolean
): string {
    const cleaned = cleanNodeId(nodeId);
    const doc = D2Code.parse(d2Code);
    let sel = doc.node(cleaned);
    if (!sel.exists()) sel = doc.node(getLocalNodeId(cleaned));
    if (!sel.exists()) return d2Code;
    if (enabled) {
        sel.set('style.shadow', 'true');
    } else {
        sel.remove('style.shadow');
    }
    return doc.toString();
}

/**
 * Apply or remove animated for a specific connection type (->, <-, --, <->)
 */
export function applyAnimatedToConnectionType(
    d2Code: string,
    connectionType: D2ConnectionType,
    enabled: boolean
): string {
    const normalized = (NORMALIZE_ARROW[connectionType] ?? connectionType) as D2ConnectionType;
    const patterns = EDGE_PATTERNS_BY_TYPE[normalized];
    if (!patterns) return d2Code;

    let result = d2Code;
    result = result.replace(buildRemoveAnimatedForArrowRegex(normalized), '');

    if (enabled) {
        const rules = patterns.map(
            (p) =>
                `${p}: {
  style.animated: true
}`
        );
        result = result.trimStart();
        result = rules.join('\n\n') + '\n\n' + result;
    }

    return result;
}

/**
 * Removes existing shadow and animated rules, then adds new ones if enabled.
 * @deprecated Use applyShadowToNode and applyAnimatedToConnectionType for per-element control
 */
export function applyShadowAndAnimatedToD2Code(
    d2Code: string,
    shadow: boolean,
    animated: boolean
): string {
    let result = d2Code;

    result = result.replace(REMOVE_NODE_SHADOW_REGEX, '');
    result = result.replace(REMOVE_EDGE_ANIMATED_REGEX, '');

    const rules: string[] = [];

    if (shadow) {
        rules.push(`**: {
  style.shadow: true
}`);
    }

    if (animated) {
        const patterns = getEdgePatternsForAnimated(result);
        patterns.forEach((pattern) => {
            rules.push(`${pattern}: {
  style.animated: true
}`);
        });
    }

    if (rules.length > 0) {
        result = result.trimStart();
        result = rules.join('\n\n') + '\n\n' + result;
    }

    return result;
}
