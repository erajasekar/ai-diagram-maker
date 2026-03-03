/**
 * Utility functions for D2 style.shadow (nodes) and style.animated (connections).
 * All operations target specific elements by ID or line range via the d2-document abstraction.
 */

import type { D2ConnectionType } from './d2-parser/constants';
import { D2Code } from './d2-document';
import { EDGE_ARROW_CAPTURE_REGEX } from './d2-parser/parser/regex-constants';

/** Extract connection type from edge id like "a -> b" or "CDN -> A" */
export function extractConnectionTypeFromEdgeId(edgeId: string): D2ConnectionType | null {
    const m = edgeId.match(EDGE_ARROW_CAPTURE_REGEX);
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

