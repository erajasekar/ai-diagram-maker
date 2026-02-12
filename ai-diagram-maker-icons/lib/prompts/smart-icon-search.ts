/**
 * Smart Icon Search Prompts
 * LLM prompts for intelligently selecting the best icon from search results
 */

import { Icon } from "../types/icon";

/**
 * System prompt for smart icon selection
 * Explains the task and guidelines for selecting the best icon
 */
export const SMART_ICON_SEARCH_SYSTEM_PROMPT = `You are an expert at selecting the most appropriate icons for software engineering diagrams and technical documentation.

Your task is to analyze a list of icon candidates and select the single best icon that matches the user's search query and context.

Guidelines:
1. Consider the search query and any provided context information
2. Prioritize semantic meaning over literal text matching
3. Consider the diagram context (e.g., for AWS diagrams, prefer AWS-specific icons)
4. Consider the parent node or surrounding elements if provided
5. Match the icon category to the use case (e.g., database icons for data storage, cloud icons for cloud services)
6. When context includes specific platforms (AWS, Azure, GCP), strongly prefer icons from that platform
7. For generic terms with platform context, choose platform-specific variants (e.g., "database" in AWS context → choose AWS RDS/DynamoDB)
8. Consider the technical domain and choose icons that best represent the concept

Output format:
- Return ONLY the icon ID of the best match
- Do not include any explanation or additional text
- Just the ID string, nothing else`;

/**
 * Build the user prompt for smart icon selection
 * 
 * @param query - The user's search query
 * @param icons - Array of icon candidates from initial search
 * @param context - Optional context object with any key-value pairs
 * @returns Formatted prompt string for the LLM
 */
export function buildSmartIconSearchPrompt(
  query: string,
  icons: Icon[],
  context?: Record<string, any>
): string {
  // Build the icon candidates section
  const iconCandidates = icons.map((icon) => ({
    id: icon.id,
    name: icon.name,
    keywords: icon.keywords,
    category: icon.category,
    subcategory: icon.subcategory,
  }));

  let prompt = `Search Query: "${query}"\n\n`;

  // Add context if provided
  if (context && Object.keys(context).length > 0) {
    prompt += `Context:\n${JSON.stringify(context, null, 2)}\n\n`;
  }

  // Add icon candidates
  prompt += `Icon Candidates (${icons.length} options):\n`;
  prompt += JSON.stringify(iconCandidates, null, 2);
  prompt += `\n\nSelect the best matching icon ID:`;

  return prompt;
}
