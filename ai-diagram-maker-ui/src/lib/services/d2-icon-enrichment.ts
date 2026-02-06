/**
 * D2 icon enrichment service - adds icons to D2 diagrams
 */

import type { IconEnrichmentResult, IconProgressCallback } from '@/types/icons';
import { searchIcon, searchIconsBatch } from './icon-search';
import {
    extractNodesForEnrichment,
    insertIconIntoNode,
    nodeHasIcon
} from './d2-node-extraction';

/**
 * Extract edges from D2 code for validation purposes
 * Detects all edge definitions including multi-line edges with blocks
 */
function extractEdgesForValidation(d2Code: string): string[] {
    const edges: string[] = [];
    const lines = d2Code.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();

        // Look for lines that contain edge operators at the start
        // This matches: NodeA -> NodeB (with any label/block after)
        const edgeMatch = trimmed.match(/^([A-Za-z_][\w\-]*)\s*(->|<-|-->|<--)\s*([A-Za-z_][\w\-]*)/);

        if (edgeMatch) {
            const [, source, operator, target] = edgeMatch;
            // Create a unique identifier for this edge (source -> target)
            const edgeId = `${source} ${operator} ${target}`;
            edges.push(`Line ${i + 1}: ${edgeId}`);
        }
    }

    return edges;
}

/**
 * Enrich D2 code with icons for all nodes
 */
export async function enrichD2WithIcons(
    d2Code: string,
    onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
    try {
        // Extract nodes from D2 code
        const nodes = extractNodesForEnrichment(d2Code);

        if (nodes.length === 0) {
            return { enrichedCode: d2Code, iconCount: 0 };
        }

        // Filter nodes that already have icons
        const nodesToEnrich = nodes.filter(node => !nodeHasIcon(d2Code, node.id));

        if (nodesToEnrich.length === 0) {
            return { enrichedCode: d2Code, iconCount: 0 };
        }

        // Search for icons
        const queries = nodesToEnrich.map(node => node.label || node.id);
        const iconResults = await searchIconsBatch(queries);

        // Apply icons to D2 code
        let enrichedCode = d2Code;
        let iconCount = 0;
        const failedNodes: string[] = [];

        // Sort nodes by their appearance in REVERSE order (bottom to top)
        // This ensures that when we insert node blocks, we don't shift line numbers
        // of nodes we haven't processed yet (nodes earlier in the file)
        const sortedNodes = [...nodesToEnrich].sort((a, b) => b.range.start - a.range.start);

        // Extract edges from original code for validation
        const originalEdges = extractEdgesForValidation(d2Code);

        for (const node of sortedNodes) {
            const query = node.label || node.id;
            const iconUrl = iconResults.get(query);

            if (iconUrl) {
                const previousCode = enrichedCode;
                enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl);

                // Validate that we didn't corrupt edges
                const newEdges = extractEdgesForValidation(enrichedCode);

                if (newEdges.length < originalEdges.length) {
                    // Rollback this node's icon insertion
                    enrichedCode = previousCode;
                    failedNodes.push(node.id);
                    continue;
                }

                iconCount++;
            } else {
                failedNodes.push(node.id);
            }

            // Call progress callback
            if (onProgress) {
                onProgress(node.id, iconUrl || null);
            }
        }

        return {
            enrichedCode,
            iconCount,
            failedNodes: failedNodes.length > 0 ? failedNodes : undefined
        };
    } catch (error) {
        return { enrichedCode: d2Code, iconCount: 0 };
    }
}

/**
 * Enrich D2 code with icons progressively (one at a time)
 */
export async function enrichD2WithIconsProgressive(
    d2Code: string,
    onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
    try {
        const nodes = extractNodesForEnrichment(d2Code);

        if (nodes.length === 0) {
            return { enrichedCode: d2Code, iconCount: 0 };
        }

        let enrichedCode = d2Code;
        let iconCount = 0;
        const failedNodes: string[] = [];

        // Process nodes one by one
        for (const node of nodes) {
            // Skip if node already has icon
            if (nodeHasIcon(enrichedCode, node.id)) {
                continue;
            }

            const query = node.label || node.id;
            const iconUrl = await searchIcon(query);

            if (iconUrl) {
                enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl);
                iconCount++;
            } else {
                failedNodes.push(node.id);
            }

            // Call progress callback after each icon
            if (onProgress) {
                onProgress(node.id, iconUrl);
            }
        }

        return {
            enrichedCode,
            iconCount,
            failedNodes: failedNodes.length > 0 ? failedNodes : undefined
        };
    } catch (error) {
        return { enrichedCode: d2Code, iconCount: 0 };
    }
}
