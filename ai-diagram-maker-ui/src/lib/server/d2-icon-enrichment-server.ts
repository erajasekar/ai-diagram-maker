/**
 * Server-side D2 icon enrichment service
 *
 * Mirrors the logic in src/lib/services/d2-icon-enrichment.ts but avoids the
 * relative-URL /api/v1/icons/smart-search internal route.  Instead it calls
 * batchSmartSearchIcons() directly — customFetch already detects the server
 * context (typeof window === 'undefined') and routes to the external icon
 * service URL with the correct API key.
 *
 * Cache and analytics handling is equivalent to the smart-search route.
 */

import type { IconEnrichmentResult } from '@/types/icons';
import { batchSmartSearchIcons } from '@/lib/api/icon-api/icons/icons';
import type { BatchSmartSearchRequest, BatchNode, DiagramContext, NodeIconResult } from '@/lib/api/icon-api/models';
import { getCache } from '@/lib/cache/cache-factory';
import { logSuccessfulIconSearch, trackMissingIcon } from '@/prisma/iconAnalyticsFunctions';
import {
  extractNodesForEnrichment,
  insertIconIntoNode,
  nodeHasIcon,
} from '@/lib/services/d2-node-extraction';
import {
  EDGE_VALIDATION_REGEX,
  CLASS_SHAPE_REGEX,
  SQL_TABLE_SHAPE_REGEX,
  CLASS_TITLE_REGEX,
  ERD_TITLE_REGEX,
} from '@/lib/d2-parser/parser/regex-constants';
import { analyzeNodeContext, shouldUseImageShape } from '@/lib/services/icon-shape-optimizer';
import { extractTitleFromD2Code } from '@/lib/d2-parser';

const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'smart-icon:';
const BATCH_TIMEOUT_MS = 30_000;

function getCacheKey(node: BatchNode): string {
  const contextKey = node.context ? `:${JSON.stringify(node.context)}` : '';
  return `${CACHE_KEY_PREFIX}${node.label.toLowerCase()}${contextKey}`;
}

async function getCachedIconResults(
  nodes: BatchNode[]
): Promise<{ cachedResults: Map<string, NodeIconResult>; uncachedNodes: BatchNode[] }> {
  const cache = getCache();
  const cachedResults = new Map<string, NodeIconResult>();
  const uncachedNodes: BatchNode[] = [];

  await Promise.all(
    nodes.map(async (node) => {
      try {
        const cached = await cache.get(getCacheKey(node));
        if (cached) {
          cachedResults.set(node.id, JSON.parse(cached) as NodeIconResult);
        } else {
          uncachedNodes.push(node);
        }
      } catch {
        uncachedNodes.push(node);
      }
    })
  );

  return { cachedResults, uncachedNodes };
}

async function writeCacheResults(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>
): Promise<void> {
  const cache = getCache();
  await Promise.allSettled(
    nodes.map(async (node) => {
      const result = results[node.id];
      if (!result) return;
      try {
        await cache.set(getCacheKey(node), JSON.stringify(result), CACHE_TTL_SECONDS);
      } catch {
        // non-fatal
      }
    })
  );
}

function trackAnalytics(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>
): void {
  for (const node of nodes) {
    const result = results[node.id];
    if (result?.iconUrl) {
      logSuccessfulIconSearch(node.label, result.iconUrl).catch(() => {});
    } else {
      trackMissingIcon(node.label).catch(() => {});
    }
  }
}

function extractDiagramContext(d2Code: string): DiagramContext | undefined {
  const title = extractTitleFromD2Code(d2Code);
  return title ? { title } : undefined;
}

function extractEdgesForValidation(d2Code: string): string[] {
  const edges: string[] = [];
  const lines = d2Code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const edgeMatch = lines[i].trim().match(EDGE_VALIDATION_REGEX);
    if (edgeMatch) {
      const [, source, operator, target] = edgeMatch;
      edges.push(`Line ${i + 1}: ${source} ${operator} ${target}`);
    }
  }
  return edges;
}

/**
 * Fetch icon URLs for a batch of nodes, using cache first and falling back to
 * the external icon service.  Returns a map of node id → icon URL.
 */
async function fetchIconsForNodes(
  nodes: BatchNode[],
  diagramContext?: DiagramContext
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();

  if (nodes.length === 0) return results;

  const { cachedResults, uncachedNodes } = await getCachedIconResults(nodes);

  // Populate map from cache
  cachedResults.forEach((result, nodeId) => {
    results.set(nodeId, result.iconUrl ?? null);
  });

  if (uncachedNodes.length === 0) return results;

  // Call external icon service directly (customFetch handles server-side URL + auth)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BATCH_TIMEOUT_MS);

  try {
    const request: BatchSmartSearchRequest = {
      nodes: uncachedNodes,
      diagramContext,
      topK: 5,
    };

    const response = await batchSmartSearchIcons(request, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.status !== 200) {
      console.error(`Server-side icon search failed: ${response.status}`);
      uncachedNodes.forEach((n) => results.set(n.id, null));
      return results;
    }

    const data = response.data as { results: Record<string, NodeIconResult> };
    const serviceResults: Record<string, NodeIconResult> = data.results ?? {};

    uncachedNodes.forEach((node) => {
      results.set(node.id, serviceResults[node.id]?.iconUrl ?? null);
    });

    // Write cache and analytics (fire and forget)
    writeCacheResults(uncachedNodes, serviceResults).catch(() => {});
    trackAnalytics(uncachedNodes, serviceResults);
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name !== 'AbortError') {
      console.error('Server-side icon search error:', error);
    }
    uncachedNodes.forEach((n) => results.set(n.id, null));
  }

  return results;
}

/**
 * Server-side equivalent of enrichD2WithIcons().
 *
 * Adds icons to D2 diagram nodes without going through the internal
 * /api/v1/icons/smart-search route.
 */
export async function enrichD2WithIconsServerSide(d2Code: string): Promise<IconEnrichmentResult> {
  try {
    // Skip UML class / ERD / sql_table diagrams
    if (
      CLASS_SHAPE_REGEX.test(d2Code) ||
      SQL_TABLE_SHAPE_REGEX.test(d2Code) ||
      CLASS_TITLE_REGEX.test(d2Code) ||
      ERD_TITLE_REGEX.test(d2Code)
    ) {
      return { enrichedCode: d2Code, iconCount: 0 };
    }

    const nodes = extractNodesForEnrichment(d2Code);
    if (nodes.length === 0) return { enrichedCode: d2Code, iconCount: 0 };

    const nodesToEnrich = nodes.filter((n) => !nodeHasIcon(d2Code, n.id, n.range.start));
    if (nodesToEnrich.length === 0) return { enrichedCode: d2Code, iconCount: 0 };

    const diagramContext = extractDiagramContext(d2Code);

    const batchNodes: BatchNode[] = nodesToEnrich.map((n) => ({
      id: n.id,
      label: n.label || n.id,
    }));

    const iconResults = await fetchIconsForNodes(batchNodes, diagramContext);

    let enrichedCode = d2Code;
    let iconCount = 0;
    const failedNodes: string[] = [];

    // Process bottom-to-top to keep line numbers stable
    const sortedNodes = [...nodesToEnrich].sort((a, b) => b.range.start - a.range.start);
    const originalEdges = extractEdgesForValidation(d2Code);

    for (const node of sortedNodes) {
      const iconUrl = iconResults.get(node.id);

      if (iconUrl) {
        const previousCode = enrichedCode;
        const nodeContext = analyzeNodeContext(enrichedCode, node.id);
        const useImageShape = shouldUseImageShape(nodeContext);

        enrichedCode = insertIconIntoNode(enrichedCode, node.id, iconUrl, node.range.start, useImageShape);

        // Rollback if edge integrity was broken
        if (extractEdgesForValidation(enrichedCode).length < originalEdges.length) {
          enrichedCode = previousCode;
          failedNodes.push(node.id);
          continue;
        }

        iconCount++;
      } else {
        failedNodes.push(node.id);
      }
    }

    return {
      enrichedCode,
      iconCount,
      failedNodes: failedNodes.length > 0 ? failedNodes : undefined,
    };
  } catch (error) {
    console.error('Server-side icon enrichment error:', error);
    return { enrichedCode: d2Code, iconCount: 0 };
  }
}
