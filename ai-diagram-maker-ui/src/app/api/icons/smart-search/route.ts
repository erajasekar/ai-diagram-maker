/**
 * Smart Icon Search API Route - Batch processing with caching
 * 
 * This endpoint accepts a batch of nodes and intelligently:
 * 1. Checks cache for each node label
 * 2. Filters out cached results
 * 3. Sends request to smart icon search service only for uncached nodes
 * 4. Combines cached and newly fetched results
 * 5. Returns unified response in BatchSmartSearchResult format
 * 
 * Uses Redis/Memory cache based on CACHE_PROVIDER env var to cache icon search results.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCache } from '@/lib/cache/cache-factory';
import { batchSmartSearchIcons } from '@/lib/api/icon-api/icons/icons';
import type { 
  BatchSmartSearchRequest, 
  BatchSmartSearchResult,
  NodeIconResult,
  BatchNode
} from '@/lib/api/icon-api/models';
import { config } from '@/lib/config';

const TIMEOUT_MS = 30000; // 30 seconds for batch processing
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'smart-icon:';

/**
 * Generate cache key for a node's smart icon search
 * Includes label and context to ensure cache accuracy
 */
function getCacheKey(node: BatchNode): string {
  const contextKey = node.context 
    ? `:${JSON.stringify(node.context)}` 
    : '';
  return `${CACHE_KEY_PREFIX}${node.label.toLowerCase()}${contextKey}`;
}

/**
 * Check cache for multiple nodes and return cached results
 */
async function getCachedResults(
  nodes: BatchNode[]
): Promise<{
  cachedResults: Map<string, NodeIconResult>;
  uncachedNodes: BatchNode[];
}> {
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
          console.log(`💾 RAJA Cache hit for node "${node.id}" (label: "${node.label}")`);
        } else {
          uncachedNodes.push(node);
          console.log(`🔍 RAJA Cache miss for node "${node.id}" (label: "${node.label}")`);
        }
      } catch (cacheError) {
        console.warn(`⚠️ Cache read error for node "${node.id}":`, cacheError);
        uncachedNodes.push(node);
      }
    })
  );

  return { cachedResults, uncachedNodes };
}

/**
 * Cache results for nodes
 */
async function cacheResults(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>
): Promise<void> {
  const cache = getCache();
  
  await Promise.allSettled(
    nodes.map(async (node) => {
      const result = results[node.id];
      if (result) {
        const cacheKey = getCacheKey(node);
        try {
          await cache.set(cacheKey, JSON.stringify(result), CACHE_TTL_SECONDS);
          console.log(`💾 Cached result for node "${node.id}"`);
        } catch (cacheError) {
          console.error(`❌ Failed to cache result for node "${node.id}":`, cacheError);
        }
      }
    })
  );
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = config.icon.apiKey?.trim();

    if (!apiKey) {
      console.error('❌ ICON_SEARCH_API_KEY environment variable not set');
      return NextResponse.json(
        { error: 'Icon API key not configured' },
        { status: 500 }
      );
    }

    // Parse request body
    const body = await request.json() as BatchSmartSearchRequest;
    
    // Validate request
    if (!body.nodes || !Array.isArray(body.nodes) || body.nodes.length === 0) {
      return NextResponse.json(
        { error: 'Request must include "nodes" array with at least one node' },
        { status: 400 }
      );
    }

    if (body.nodes.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 nodes allowed per request' },
        { status: 400 }
      );
    }

    // Validate each node
    for (const node of body.nodes) {
      if (!node.id || !node.label) {
        return NextResponse.json(
          { error: 'Each node must have "id" and "label" fields' },
          { status: 400 }
        );
      }
    }

    console.log(`🔍 Smart icon search request: ${body.nodes.length} nodes`);
    
    // Step 1: Check cache for all nodes
    const { cachedResults, uncachedNodes } = await getCachedResults(body.nodes);
    
    console.log(`📊 RAJA Cache stats: ${cachedResults.size} cached, ${uncachedNodes.length} uncached`);

    let finalResults: Record<string, NodeIconResult> = {};
    let metadata = {
      totalNodes: body.nodes.length,
      cachedNodes: cachedResults.size,
      searchedNodes: uncachedNodes.length,
      took: 0,
      llmProcessingTime: 0,
      searchTime: 0,
    };
    let failedNodes: Array<{ nodeId: string; reason: string }> = [];

    // Convert cached results to final format
    cachedResults.forEach((result, nodeId) => {
      finalResults[nodeId] = result;
    });

    // Step 2: If there are uncached nodes, send them to smart search service
    if (uncachedNodes.length > 0) {
      console.log(`🚀 Sending ${uncachedNodes.length} nodes to smart icon search service`);
      
      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        // Call the smart search service with only uncached nodes
        const smartSearchRequest: BatchSmartSearchRequest = {
          nodes: uncachedNodes,
          diagramContext: body.diagramContext,
          topK: body.topK,
          category: body.category,
          source: body.source,
        };

        const response = await batchSmartSearchIcons(smartSearchRequest, {
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Check response status
        if (response.status !== 200) {
          console.error(`❌ Smart icon search failed: ${response.status}`);
          return NextResponse.json(
            { 
              error: `Smart icon search failed with status ${response.status}`,
              details: response.data
            },
            { status: response.status }
          );
        }

        const searchResult = response.data as BatchSmartSearchResult;
        
        // Merge newly fetched results
        finalResults = { ...finalResults, ...searchResult.results };
        
        // Update metadata
        metadata = {
          ...metadata,
          took: searchResult.metadata.took,
          llmProcessingTime: searchResult.metadata.llmProcessingTime || 0,
          searchTime: searchResult.metadata.searchTime || 0,
        };
        
        // Capture failed nodes
        if (searchResult.failedNodes && searchResult.failedNodes.length > 0) {
          failedNodes = searchResult.failedNodes;
        }

        console.log(`✅ Smart icon search success: ${Object.keys(searchResult.results).length} results from service`);

        // Step 3: Cache the newly fetched results (async, don't block response)
        cacheResults(uncachedNodes, searchResult.results)
          .catch(err => console.error('Failed to cache smart icon search results:', err));

      } catch (fetchError) {
        clearTimeout(timeoutId);

        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          console.error(`⏱️ Smart icon search timeout`);
          return NextResponse.json(
            { error: 'Smart icon search timeout' },
            { status: 504 }
          );
        }

        throw fetchError;
      }
    }

    // Step 4: Build final response
    const responseData: BatchSmartSearchResult = {
      results: finalResults,
      failedNodes,
      metadata,
    };

    console.log(`✅ RAJA Smart icon search complete: ${Object.keys(finalResults).length} total results (${cachedResults.size} from cache, ${Object.keys(finalResults).length - cachedResults.size} from service)`);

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
