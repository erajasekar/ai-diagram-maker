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
 * Enrich D2 code with icons for all nodes
 */
export async function enrichD2WithIcons(
    d2Code: string,
    onProgress?: IconProgressCallback
): Promise<IconEnrichmentResult> {
    console.log('🎨 Starting icon enrichment...');

    try {
        // Extract nodes from D2 code
        const nodes = extractNodesForEnrichment(d2Code);

        if (nodes.length === 0) {
            console.log('No nodes found for icon enrichment');
            return { enrichedCode: d2Code, iconCount: 0 };
        }

        console.log(`Found ${nodes.length} nodes for icon enrichment`);

        // Filter nodes that already have icons
        const nodesToEnrich = nodes.filter(node => !nodeHasIcon(d2Code, node.id));

        if (nodesToEnrich.length === 0) {
            console.log('All nodes already have icons');
            return { enrichedCode: d2Code, iconCount: 0 };
        }

        // Search for icons
        const queries = nodesToEnrich.map(node => node.label || node.id);
        const iconResults = await searchIconsBatch(queries);

        // Apply icons to D2 code
        let enrichedCode = d2Code;
        let iconCount = 0;
        const failedNodes: string[] = [];

        // Sort nodes by their first appearance in the code (range.start)
        // This ensures Alice -> Bob inserts Alice's block before Bob's
        const sortedNodes = [...nodesToEnrich].sort((a, b) => a.range.start - b.range.start);

        for (const node of sortedNodes) {
            const query = node.label || node.id;
            const iconUrl = iconResults.get(query);

            if (iconUrl) {
                enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl);
                iconCount++;
                console.log(`✓ Added icon for "${node.id}"`);
            } else {
                failedNodes.push(node.id);
                console.log(`✗ No icon found for "${node.id}"`);
            }

            // Call progress callback
            if (onProgress) {
                onProgress(node.id, iconUrl || null);
            }
        }

        console.log(`✅ Icon enrichment complete: ${iconCount}/${nodesToEnrich.length} icons added`);

        return {
            enrichedCode,
            iconCount,
            failedNodes: failedNodes.length > 0 ? failedNodes : undefined
        };
    } catch (error) {
        console.error('Icon enrichment failed:', error);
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
    console.log('🎨 Starting progressive icon enrichment...');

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

        console.log(`✅ Progressive enrichment complete: ${iconCount} icons added`);

        return {
            enrichedCode,
            iconCount,
            failedNodes: failedNodes.length > 0 ? failedNodes : undefined
        };
    } catch (error) {
        console.error('Progressive icon enrichment failed:', error);
        return { enrichedCode: d2Code, iconCount: 0 };
    }
}
