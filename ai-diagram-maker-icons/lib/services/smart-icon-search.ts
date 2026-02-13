/**
 * Smart Icon Search Service
 * AI-powered icon selection using LLM to pick the best match from top results
 */

import { generateText, generateObject } from "ai";
import { z } from "zod";
import { iconSearch } from "./icon-search";
import { getLLMProvider } from "../utils/llm-provider";
import { 
  SmartSearchRequest, 
  SmartSearchResult,
  BatchSmartSearchRequest,
  BatchSmartSearchResult,
  NodeIconResult,
} from "../types/api";
import {
  SMART_ICON_SEARCH_SYSTEM_PROMPT,
  buildSmartIconSearchPrompt,
  BATCH_SMART_ICON_SEARCH_SYSTEM_PROMPT,
  buildBatchSmartIconSearchPrompt,
} from "../prompts/smart-icon-search";
import { Icon } from "../types/icon";

/**
 * Smart icon search with LLM-based selection
 * 
 * Process:
 * 1. Call regular search API to get topK results
 * 2. If < 2 results, return first result (no need for LLM)
 * 3. Use LLM to select the best icon based on context
 * 4. Return the selected icon in SearchResult format
 * 
 * @param request - SmartSearchRequest with query, filters, context, and topK
 * @returns SearchResult with single best icon selected by LLM
 */
export async function smartIconSearch(
  request: SmartSearchRequest
): Promise<SmartSearchResult> {
  const startTime = performance.now();
  
  // Extract topK, default to 10
  const topK = request.topK || 10;
  
  console.log(`RAJA [SmartIconSearch] Starting smart search for query: "${request.query}" with topK=${topK}`);

  // Step 1: Get top K results from regular search
  const searchRequest = {
    query: request.query,
    category: request.category,
    source: request.source,
    limit: topK, // Use provided limit or topK
    offset: request.offset || 0,
  };

  const searchStartTime = performance.now();
  const searchResults = await iconSearch.search(searchRequest);
  const searchTook = performance.now() - searchStartTime;
  
  console.log(`RAJA [SmartIconSearch] Regular search returned ${searchResults.total} results in ${searchTook.toFixed(2)}ms`);

  // Step 2: If 0 results, return empty
  if (searchResults.total === 0) {
    const took = performance.now() - startTime;
    console.log(`RAJA [SmartIconSearch] No results found, returning empty`);
    return {
      icons: [],
      total: 0,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  // Step 3: If only 1 result, no need for LLM selection
  if (searchResults.total === 1) {
    const took = performance.now() - startTime;
    console.log(`RAJA [SmartIconSearch] Only 1 result, skipping LLM selection`);
    return {
      icons: searchResults.icons,
      total: 1,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  // Step 4: Use LLM to select the best icon
  try {
    const llmStartTime = performance.now();
    const llmProvider = getLLMProvider();
    
    console.log(`RAJA [SmartIconSearch] Using ${llmProvider.name} for selection from ${searchResults.icons.length} candidates`);

    const prompt = buildSmartIconSearchPrompt(
      request.query,
      searchResults.icons,
      request.context
    );

    const { text: selectedIconId } = await generateText({
      model: llmProvider.model,
      system: SMART_ICON_SEARCH_SYSTEM_PROMPT,
      prompt,
      temperature: 0.3, // Lower temperature for more consistent selection
      maxTokens: 100, // We only need the icon ID
    });

    const llmTook = performance.now() - llmStartTime;
    console.log(`RAJA [SmartIconSearch] LLM selected icon: ${selectedIconId.trim()} in ${llmTook.toFixed(2)}ms`);

    // Find the selected icon
    const trimmedId = selectedIconId.trim();
    const selectedIcon = searchResults.icons.find(
      (icon) => icon.id === trimmedId
    );

    if (!selectedIcon) {
      console.warn(
        `RAJA [SmartIconSearch] LLM returned invalid icon ID: "${trimmedId}", falling back to first result`
      );
      const took = performance.now() - startTime;
      return {
        icons: [searchResults.icons[0]],
        total: 1,
        query: request.query,
        took: parseFloat(took.toFixed(2)),
        llmProvider: llmProvider.name,
      };
    }

    const took = performance.now() - startTime;
    console.log(`RAJA [SmartIconSearch] Smart search completed in ${took.toFixed(2)}ms (search: ${searchTook.toFixed(2)}ms, LLM: ${llmTook.toFixed(2)}ms)`);

    return {
      icons: [selectedIcon],
      total: 1,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
      llmProvider: llmProvider.name,
    };
  } catch (error) {
    // Fallback to first result if LLM fails
    console.error(
      `RAJA [SmartIconSearch] LLM selection failed, falling back to first result:`,
      error
    );
    const took = performance.now() - startTime;
    return {
      icons: [searchResults.icons[0]],
      total: 1,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }
}

/**
 * Zod schema for batch icon selection structured output
 */
const BatchIconSelectionSchema = z.object({
  selections: z.array(z.object({
    nodeId: z.string().describe("ID of the node"),
    selectedIconId: z.string().describe("ID of the selected icon"),
    reasoning: z.string().optional().describe("Optional reasoning for the selection"),
  })).describe("Array of icon selections for each node"),
});

/**
 * Batch smart icon search with LLM-based selection
 * 
 * Process:
 * 1. Extract all node labels and perform batch search to get topK results per label
 * 2. Build comprehensive LLM prompt with diagram context and all nodes
 * 3. Use LLM with structured output to select best icon for each node
 * 4. Map selections back to node IDs and return results
 * 
 * @param request - BatchSmartSearchRequest with nodes, diagramContext, and filters
 * @returns BatchSmartSearchResult with icon selections for each node
 */
export async function batchSmartIconSearch(
  request: BatchSmartSearchRequest
): Promise<BatchSmartSearchResult> {
  const startTime = performance.now();
  
  const topK = request.topK || 10;
  const totalNodes = request.nodes.length;
  
  console.log(`RAJA [BatchSmartIconSearch] Starting batch search for ${totalNodes} nodes with topK=${topK}`);

  // Step 1: Extract unique labels and perform batch search
  const labels = request.nodes.map(node => node.label);
  const uniqueLabels = Array.from(new Set(labels));
  
  console.log(`RAJA [BatchSmartIconSearch] Searching for ${uniqueLabels.length} unique labels`);

  const searchStartTime = performance.now();
  const searchResultsMap = await iconSearch.batchSearch(uniqueLabels, {
    category: request.category,
    source: request.source,
    limit: topK,
  });
  const searchTook = performance.now() - searchStartTime;
  
  console.log(`RAJA [BatchSmartIconSearch] Batch search completed in ${searchTook.toFixed(2)}ms`);

  // Step 2: Build node-to-icons mapping
  const nodeIconCandidates = new Map<string, Icon[]>();
  const failedNodes: Array<{ nodeId: string; nodeLabel: string; reason: string }> = [];

  request.nodes.forEach(node => {
    const searchResult = searchResultsMap.get(node.label);
    
    if (!searchResult || searchResult.total === 0) {
      console.warn(`RAJA [BatchSmartIconSearch] No results found for node "${node.id}" (label: "${node.label}")`);
      failedNodes.push({
        nodeId: node.id,
        nodeLabel: node.label,
        reason: "No matching icons found",
      });
      nodeIconCandidates.set(node.id, []);
    } else {
      nodeIconCandidates.set(node.id, searchResult.icons);
    }
  });

  // Step 3: Filter out nodes with no candidates
  const nodesWithCandidates = request.nodes.filter(node => {
    const candidates = nodeIconCandidates.get(node.id) || [];
    return candidates.length > 0;
  });

  // If no nodes have candidates, return early
  if (nodesWithCandidates.length === 0) {
    const took = performance.now() - startTime;
    console.log(`RAJA [BatchSmartIconSearch] No nodes have icon candidates, returning empty`);
    
    return {
      results: {},
      failedNodes: failedNodes.length > 0 ? failedNodes : undefined,
      metadata: {
        totalNodes,
        successCount: 0,
        executionTimeMs: parseFloat(took.toFixed(2)),
        searchTimeMs: parseFloat(searchTook.toFixed(2)),
      },
    };
  }

  // Step 4: If all nodes have exactly 1 candidate, skip LLM
  const allSingleCandidate = nodesWithCandidates.every(node => {
    const candidates = nodeIconCandidates.get(node.id) || [];
    return candidates.length === 1;
  });

  if (allSingleCandidate) {
    const took = performance.now() - startTime;
    console.log(`RAJA [BatchSmartIconSearch] All nodes have single candidate, skipping LLM`);
    
    const results: Record<string, NodeIconResult> = {};
    nodesWithCandidates.forEach(node => {
      const icon = nodeIconCandidates.get(node.id)![0];
      results[node.id] = {
        iconUrl: icon.url,
        iconName: icon.name,
        nodeLabel: node.label,
        iconId: icon.id,
      };
    });

    return {
      results,
      failedNodes: failedNodes.length > 0 ? failedNodes : undefined,
      metadata: {
        totalNodes,
        successCount: nodesWithCandidates.length,
        executionTimeMs: parseFloat(took.toFixed(2)),
        searchTimeMs: parseFloat(searchTook.toFixed(2)),
      },
    };
  }

  // Step 5: Use LLM with structured output to select icons
  try {
    const llmStartTime = performance.now();
    const llmProvider = getLLMProvider();
    
    console.log(`RAJA [BatchSmartIconSearch] Using ${llmProvider.name} for batch selection`);

    const prompt = buildBatchSmartIconSearchPrompt(
      nodesWithCandidates,
      nodeIconCandidates,
      request.diagramContext
    );

    const { object: llmResponse } = await generateObject({
      model: llmProvider.model,
      schema: BatchIconSelectionSchema,
      system: BATCH_SMART_ICON_SEARCH_SYSTEM_PROMPT,
      prompt,
      temperature: 0.3,
    });

    const llmTook = performance.now() - llmStartTime;
    console.log(`RAJA [BatchSmartIconSearch] LLM completed in ${llmTook.toFixed(2)}ms, received ${llmResponse.selections.length} selections`);

    // Step 6: Map LLM selections to results
    const results: Record<string, NodeIconResult> = {};
    const llmFailedNodes: Array<{ nodeId: string; nodeLabel: string; reason: string }> = [];

    llmResponse.selections.forEach(selection => {
      const node = nodesWithCandidates.find(n => n.id === selection.nodeId);
      
      if (!node) {
        console.warn(`RAJA [BatchSmartIconSearch] LLM returned unknown node ID: ${selection.nodeId}`);
        return;
      }

      const candidates = nodeIconCandidates.get(node.id) || [];
      const selectedIcon = candidates.find(icon => icon.id === selection.selectedIconId);

      if (!selectedIcon) {
        console.warn(
          `RAJA [BatchSmartIconSearch] LLM returned invalid icon ID "${selection.selectedIconId}" for node "${node.id}", using first result`
        );
        
        if (candidates.length > 0) {
          const fallbackIcon = candidates[0];
          results[node.id] = {
            iconUrl: fallbackIcon.url,
            iconName: fallbackIcon.name,
            nodeLabel: node.label,
            iconId: fallbackIcon.id,
          };
        } else {
          llmFailedNodes.push({
            nodeId: node.id,
            nodeLabel: node.label,
            reason: "LLM returned invalid icon ID and no fallback available",
          });
        }
      } else {
        results[node.id] = {
          iconUrl: selectedIcon.url,
          iconName: selectedIcon.name,
          nodeLabel: node.label,
          iconId: selectedIcon.id,
        };
      }
    });

    // Check for nodes that LLM didn't return selections for
    nodesWithCandidates.forEach(node => {
      if (!results[node.id]) {
        console.warn(`RAJA [BatchSmartIconSearch] LLM didn't return selection for node "${node.id}", using first result`);
        const candidates = nodeIconCandidates.get(node.id) || [];
        
        if (candidates.length > 0) {
          const fallbackIcon = candidates[0];
          results[node.id] = {
            iconUrl: fallbackIcon.url,
            iconName: fallbackIcon.name,
            nodeLabel: node.label,
            iconId: fallbackIcon.id,
          };
        } else {
          llmFailedNodes.push({
            nodeId: node.id,
            nodeLabel: node.label,
            reason: "LLM didn't return selection and no fallback available",
          });
        }
      }
    });

    const took = performance.now() - startTime;
    const allFailedNodes = [...failedNodes, ...llmFailedNodes];
    
    console.log(`RAJA [BatchSmartIconSearch] Batch search completed in ${took.toFixed(2)}ms (search: ${searchTook.toFixed(2)}ms, LLM: ${llmTook.toFixed(2)}ms)`);

    return {
      results,
      failedNodes: allFailedNodes.length > 0 ? allFailedNodes : undefined,
      metadata: {
        totalNodes,
        successCount: Object.keys(results).length,
        llmProvider: llmProvider.name,
        executionTimeMs: parseFloat(took.toFixed(2)),
        searchTimeMs: parseFloat(searchTook.toFixed(2)),
        llmTimeMs: parseFloat(llmTook.toFixed(2)),
      },
    };

  } catch (error) {
    // Fallback: use first result for each node
    console.error(
      `RAJA [BatchSmartIconSearch] LLM selection failed, falling back to first results:`,
      error
    );
    
    const results: Record<string, NodeIconResult> = {};
    nodesWithCandidates.forEach(node => {
      const candidates = nodeIconCandidates.get(node.id) || [];
      if (candidates.length > 0) {
        const icon = candidates[0];
        results[node.id] = {
          iconUrl: icon.url,
          iconName: icon.name,
          nodeLabel: node.label,
          iconId: icon.id,
        };
      }
    });

    const took = performance.now() - startTime;
    
    return {
      results,
      failedNodes: failedNodes.length > 0 ? failedNodes : undefined,
      metadata: {
        totalNodes,
        successCount: Object.keys(results).length,
        executionTimeMs: parseFloat(took.toFixed(2)),
        searchTimeMs: parseFloat(searchTook.toFixed(2)),
      },
    };
  }
}
