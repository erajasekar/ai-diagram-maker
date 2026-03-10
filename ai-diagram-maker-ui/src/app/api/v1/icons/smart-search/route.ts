/**
 * Smart Icon Search API Route - Batch processing with caching
 * POST /api/v1/icons/smart-search
 *
 * This endpoint accepts a batch of nodes and intelligently:
 * 1. Checks cache for each node label + context
 * 2. Filters out cached results
 * 3. Sends request to smart icon search service only for uncached nodes
 * 4. Combines cached and newly fetched results
 * 5. Tracks analytics for successful and failed searches
 * 6. Returns unified response in BatchSmartSearchResult format
 *
 * Uses Redis/Memory cache based on CACHE_PROVIDER env var to cache icon search results.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { batchSmartSearchIcons } from '@/lib/api/icon-api/icons/icons';
import type {
  BatchSmartSearchRequest,
  BatchSmartSearchResult,
  BatchSmartSearchResultMetadata,
  NodeIconResult,
  BatchNode
} from '@/lib/api/icon-api/models';
import { config } from '@/lib/config';
import {
  logSuccessfulIconSearch,
  trackMissingIcon
} from '@/prisma/iconAnalyticsFunctions';

const TIMEOUT_MS = 30000; // 30 seconds for batch processing
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'smart-icon:';
const MAX_NODES_PER_REQUEST = 50;

interface CachedResults {
  cachedResults: Map<string, NodeIconResult>;
  uncachedNodes: BatchNode[];
}

interface FailedNode {
  nodeId: string;
  nodeLabel: string;
  reason: string;
}

function getCacheKey(node: BatchNode): string {
  const contextKey = node.context
    ? `:${JSON.stringify(node.context)}`
    : '';
  return `${CACHE_KEY_PREFIX}${node.label.toLowerCase()}${contextKey}`;
}

async function getCachedResults(nodes: BatchNode[]): Promise<CachedResults> {
  const cache = getCache();
  const cachedResults = new Map<string, NodeIconResult>();
  const uncachedNodes: BatchNode[] = [];

  await Promise.all(
    nodes.map(async (node) => {
      const cacheKey = getCacheKey(node);

      try {
        const cachedResult = await cache.get(cacheKey);
        if (cachedResult) {
          const parsedResult = JSON.parse(cachedResult) as NodeIconResult;
          cachedResults.set(node.id, parsedResult);
        } else {
          uncachedNodes.push(node);
        }
      } catch (cacheError) {
        console.warn(`⚠️ Cache read error for node "${node.id}":`, cacheError);
        uncachedNodes.push(node);
      }
    })
  );

  return { cachedResults, uncachedNodes };
}

async function cacheResults(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>
): Promise<void> {
  const cache = getCache();

  await Promise.allSettled(
    nodes.map(async (node) => {
      const result = results[node.id];
      if (!result) return;

      const cacheKey = getCacheKey(node);
      try {
        await cache.set(cacheKey, JSON.stringify(result), CACHE_TTL_SECONDS);
      } catch (cacheError) {
        console.error(`❌ Failed to cache result for node "${node.id}":`, cacheError);
      }
    })
  );
}

async function trackAnalytics(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>,
  failedNodes: FailedNode[]
): Promise<void> {
  const analyticsPromises: Promise<void>[] = [];

  for (const [nodeId, result] of Object.entries(results)) {
    const node = nodes.find((n) => n.id === nodeId);
    if (node) {
      analyticsPromises.push(
        logSuccessfulIconSearch(node.label, result.iconUrl).catch((err) =>
          console.error(`Failed to log search for "${node.label}":`, err)
        )
      );
    }
  }

  for (const failed of failedNodes) {
    analyticsPromises.push(
      trackMissingIcon(failed.nodeLabel).catch((err) =>
        console.error(`Failed to track missing icon for "${failed.nodeLabel}":`, err)
      )
    );
  }

  await Promise.allSettled(analyticsPromises);
}

function validateApiKey(): { valid: boolean; error?: NextResponse } {
  const apiKey = config.icon.apiKey?.trim();

  if (!apiKey) {
    console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
    return {
      valid: false,
      error: NextResponse.json(
        { error: 'Icon API key not configured' },
        { status: 500 }
      )
    };
  }

  return { valid: true };
}

function validateBatchRequest(
  body: BatchSmartSearchRequest
): { valid: boolean; error?: NextResponse } {
  if (!body.nodes || !Array.isArray(body.nodes) || body.nodes.length === 0) {
    return {
      valid: false,
      error: NextResponse.json(
        { error: 'Request must include "nodes" array with at least one node' },
        { status: 400 }
      )
    };
  }

  if (body.nodes.length > MAX_NODES_PER_REQUEST) {
    return {
      valid: false,
      error: NextResponse.json(
        { error: `Maximum ${MAX_NODES_PER_REQUEST} nodes allowed per request` },
        { status: 400 }
      )
    };
  }

  for (const node of body.nodes) {
    if (!node.id || !node.label) {
      return {
        valid: false,
        error: NextResponse.json(
          { error: 'Each node must have "id" and "label" fields' },
          { status: 400 }
        )
      };
    }
  }

  return { valid: true };
}

async function callSmartSearchService(
  request: BatchSmartSearchRequest
): Promise<{ success: boolean; data?: BatchSmartSearchResult; error?: NextResponse }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await batchSmartSearchIcons(request, {
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.status !== 200) {
      console.error(`❌ Smart icon search failed: ${response.status}`);
      return {
        success: false,
        error: NextResponse.json(
          {
            error: `Smart icon search failed with status ${response.status}`,
            details: response.data
          },
          { status: response.status }
        )
      };
    }

    return {
      success: true,
      data: response.data as BatchSmartSearchResult
    };
  } catch (fetchError) {
    clearTimeout(timeoutId);

    if (fetchError instanceof Error && fetchError.name === 'AbortError') {
      console.error(`⏱️ Smart icon search timeout`);
      return {
        success: false,
        error: NextResponse.json(
          { error: 'Smart icon search timeout' },
          { status: 504 }
        )
      };
    }

    throw fetchError;
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const apiKeyValidation = validateApiKey();
    if (!apiKeyValidation.valid) {
      return apiKeyValidation.error;
    }

    const body = (await request.json()) as BatchSmartSearchRequest;

    const requestValidation = validateBatchRequest(body);
    if (!requestValidation.valid) {
      return requestValidation.error;
    }

    console.log(`🔍 Smart icon search request: ${body.nodes.length} nodes`);

    const { cachedResults, uncachedNodes } = await getCachedResults(body.nodes);

    let finalResults: Record<string, NodeIconResult> = {};
    let failedNodes: FailedNode[] = [];
    let serviceMetadata: BatchSmartSearchResultMetadata | undefined;

    cachedResults.forEach((result, nodeId) => {
      finalResults[nodeId] = result;
    });

    if (uncachedNodes.length > 0) {
      console.log(`🚀 Sending ${uncachedNodes.length} nodes to smart icon search service`);

      const serviceRequest: BatchSmartSearchRequest = {
        nodes: uncachedNodes,
        diagramContext: body.diagramContext,
        topK: body.topK,
        category: body.category,
        source: body.source
      };

      const serviceResponse = await callSmartSearchService(serviceRequest);

      if (!serviceResponse.success) {
        return serviceResponse.error;
      }

      const searchResult = serviceResponse.data!;

      finalResults = { ...finalResults, ...searchResult.results };
      serviceMetadata = searchResult.metadata;

      if (searchResult.failedNodes && searchResult.failedNodes.length > 0) {
        failedNodes = searchResult.failedNodes;
      }

      console.log(
        `✅ Smart icon search success: ${Object.keys(searchResult.results).length} results from service`
      );

      cacheResults(uncachedNodes, searchResult.results).catch((err) =>
        console.error('Failed to cache smart icon search results:', err)
      );
    }

    trackAnalytics(body.nodes, finalResults, failedNodes).catch((err) =>
      console.error('Failed to track icon analytics:', err)
    );

    const responseData: BatchSmartSearchResult = {
      results: finalResults,
      failedNodes: failedNodes.length > 0 ? failedNodes : undefined,
      metadata: {
        ...(serviceMetadata && {
          searchTimeMs: serviceMetadata.searchTimeMs,
          llmTimeMs: serviceMetadata.llmTimeMs,
          llmProvider: serviceMetadata.llmProvider
        }),
        totalNodes: body.nodes.length,
        successCount: Object.keys(finalResults).length,
        executionTimeMs: Date.now() - startTime
      }
    };

    console.log(
      `✅ Smart icon search complete: ${Object.keys(finalResults).length} total results ` +
        `(${cachedResults.size} from cache, ${Object.keys(finalResults).length - cachedResults.size} from service)`
    );

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('❌ Smart icon search API error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
