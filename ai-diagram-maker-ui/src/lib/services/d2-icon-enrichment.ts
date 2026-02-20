/**
 * D2 icon enrichment service - adds icons to D2 diagrams
 */

import type { IconEnrichmentResult, IconProgressCallback } from '@/types/icons';
import { searchIcon, searchIconsSmartBatch } from './icon-search';
import type { BatchNode, DiagramContext } from '@/lib/api/icon-api/models';
import {
    extractNodesForEnrichment,
    insertIconIntoNode,
    nodeHasIcon
} from './d2-node-extraction';
import {
    EDGE_VALIDATION_REGEX,
    HAS_EDGE_ARROW_REGEX,
    CLASS_SHAPE_REGEX,
    SQL_TABLE_SHAPE_REGEX,
    CLASS_TITLE_REGEX,
    ERD_TITLE_REGEX
} from '@/lib/d2-parser/parser/regex-constants';
import { analyzeNodeContext, shouldUseImageShape } from './icon-shape-optimizer';
import { extractTitleFromD2Code } from '@/lib/d2-parser';

/**
 * Extract diagram-level context from D2 code to improve icon matching
 * Reuses existing extractTitleFromD2Code function
 */
function extractDiagramContext(d2Code: string): DiagramContext | undefined {
    const context: DiagramContext = {};

    // Extract title using existing utility function
    const title = extractTitleFromD2Code(d2Code);
    if (title) {
        context.title = title;
    }

    // Return context only if it has some data
    return Object.keys(context).length > 0 ? context : undefined;
}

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
 * Enrich D2 code with icons for all nodes using smart search
 * Uses batch smart search API with LLM-powered icon selection
 */
export async function enrichD2WithIcons(
    d2Code: string,
    onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
    try {
        // Skip icon enrichment for diagrams that are clearly UML/class/ERD/sequence diagrams.
        // Rules: if the code contains a class/sql_table/sequence shape declaration anywhere
        // or the title contains 'class diagram' / 'ERD' / 'entity relationship', skip enrichment.
        const lower = d2Code;
        if (
            CLASS_SHAPE_REGEX.test(lower) ||
            SQL_TABLE_SHAPE_REGEX.test(lower) ||
            CLASS_TITLE_REGEX.test(lower) ||
            ERD_TITLE_REGEX.test(lower)
        ) {
            return { enrichedCode: d2Code, iconCount: 0 };
        }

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

        // Extract diagram context for better icon matching
        const diagramContext = extractDiagramContext(d2Code);

        // Convert to BatchNode format for smart search
        const batchNodes: BatchNode[] = nodesToEnrich.map(node => ({
            id: node.id,
            label: node.label || node.id,
            // Add context if available (could be extended in the future)
            // context: { shape: 'auto' }
        }));

        // Use smart search to get icons for all nodes at once with diagram context
        const iconResults = await searchIconsSmartBatch(batchNodes, diagramContext);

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
            const iconUrl = iconResults.get(node.id);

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
        console.error('Icon enrichment error:', error);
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
