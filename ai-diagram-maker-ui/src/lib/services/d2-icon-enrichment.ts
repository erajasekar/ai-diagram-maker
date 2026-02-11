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
import {
    EDGE_VALIDATION_REGEX,
    HAS_EDGE_ARROW_REGEX
} from '@/lib/d2-parser/parser/regex-constants';
import { analyzeNodeContext, shouldUseImageShape } from './icon-shape-optimizer';

/**
 * Extract edges from D2 code for validation purposes
 * Detects all edge definitions including multi-line edges with blocks
 */
function extractEdgesForValidation(d2Code: string): string[] {
    const edges: string[] = [];
    const lines = d2Code.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const edgeMatch = trimmed.match(EDGE_VALIDATION_REGEX);

        if (edgeMatch) {
            const [, source, operator, target] = edgeMatch;
            edges.push(`Line ${i + 1}: ${source} ${operator} ${target}`);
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
        const nodesToEnrich = nodes.filter(node => !nodeHasIcon(d2Code, node.id, node.range.start));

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
                
                // Analyze node context and decide shape
                const nodeContext = analyzeNodeContext(enrichedCode, node.id);
                const useImageShape = shouldUseImageShape(nodeContext);

                // Insert icon with shape decision
                enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl, node.range.start, useImageShape);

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
            // Skip if node already has icon (check specific block)
            if (nodeHasIcon(enrichedCode, node.id, node.range.start)) {
                continue;
            }

            const query = node.label || node.id;
            const iconUrl = await searchIcon(query);

            if (iconUrl) {
                console.log('\n🎨 [enrichD2WithIconsProgressive] Processing node:', node.id);
                
                // Analyze node context and decide shape
                const nodeContext = analyzeNodeContext(enrichedCode, node.id);
                const useImageShape = shouldUseImageShape(nodeContext);

                enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl, node.range.start, useImageShape);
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
