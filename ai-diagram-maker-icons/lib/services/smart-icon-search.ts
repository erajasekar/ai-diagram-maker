/**
 * Smart Icon Search Service
 * AI-powered icon selection using LLM to pick the best match from top results
 */

import { generateText } from "ai";
import { iconSearch } from "./icon-search";
import { getLLMProvider } from "../utils/llm-provider";
import { SmartSearchRequest, SearchResult } from "../types/api";
import {
  SMART_ICON_SEARCH_SYSTEM_PROMPT,
  buildSmartIconSearchPrompt,
} from "../prompts/smart-icon-search";

export interface SmartSearchResult extends SearchResult {
  llmProvider?: string;
}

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
    limit: request.limit || topK, // Use provided limit or topK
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
