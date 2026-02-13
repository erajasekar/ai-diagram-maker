/**
 * Smart Icon Search Prompts
 * LLM prompts for intelligently selecting the best icon from search results
 */

import { Icon } from "../types/icon";
import { BatchNode, DiagramContext } from "../types/api";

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

/**
 * System prompt for batch smart icon selection
 * Explains the task and guidelines for selecting icons for multiple nodes
 */
export const BATCH_SMART_ICON_SEARCH_SYSTEM_PROMPT = `You are an expert at selecting the most appropriate icons for software engineering diagrams and technical documentation.

Your task is to analyze multiple nodes in a diagram and select the best icon for EACH node from their respective candidate lists.

Guidelines:
1. Understand the overall diagram context and purpose
2. Consider relationships between nodes when making selections
3. Maintain consistency across icon selections (e.g., if diagram is AWS-specific, prefer AWS icons)
4. Prioritize semantic meaning over literal text matching
5. When context includes specific platforms (AWS, Azure, GCP), strongly prefer icons from that platform
6. For generic terms with platform context, choose platform-specific variants (e.g., "database" in AWS context → choose AWS RDS/DynamoDB)
7. Consider node-specific context when provided (e.g., role, region, port, protocol)
8. Match icon categories to use cases (database icons for data storage, cloud icons for cloud services)
9. Ensure visual coherence across the diagram - if one node uses platform-specific icons, others should too

Important:
- You must select exactly ONE icon for EACH node
- Return selections in the specified structured format
- Each selection must include the nodeId and selectedIconId`;

/**
 * Build the user prompt for batch smart icon selection
 * 
 * @param nodes - Array of nodes with their labels and contexts
 * @param nodeIconCandidates - Map of node ID to array of icon candidates
 * @param diagramContext - Optional diagram-level context
 * @returns Formatted prompt string for the LLM
 */
export function buildBatchSmartIconSearchPrompt(
  nodes: BatchNode[],
  nodeIconCandidates: Map<string, Icon[]>,
  diagramContext?: DiagramContext
): string {
  let prompt = "";

  // Add diagram context if provided
  if (diagramContext && Object.keys(diagramContext).length > 0) {
    prompt += `Diagram Context:\n${JSON.stringify(diagramContext, null, 2)}\n\n`;
  }

  prompt += `Nodes to Process (${nodes.length} total):\n\n`;

  // Add each node with its candidates
  nodes.forEach((node, index) => {
    prompt += `${index + 1}. Node ID: "${node.id}"\n`;
    prompt += `   Label: "${node.label}"\n`;
    
    if (node.context && Object.keys(node.context).length > 0) {
      prompt += `   Context: ${JSON.stringify(node.context)}\n`;
    }

    const candidates = nodeIconCandidates.get(node.id) || [];
    
    if (candidates.length === 0) {
      prompt += `   Available Icons: NONE (no matching icons found)\n\n`;
    } else {
      prompt += `   Available Icons (${candidates.length} options):\n`;
      
      candidates.forEach((icon, iconIndex) => {
        prompt += `      ${iconIndex + 1}) Icon ID: "${icon.id}"\n`;
        prompt += `         Name: "${icon.name}"\n`;
        prompt += `         Category: ${icon.category}`;
        if (icon.subcategory) {
          prompt += ` / ${icon.subcategory}`;
        }
        prompt += `\n`;
        prompt += `         Keywords: ${icon.keywords.slice(0, 5).join(", ")}${icon.keywords.length > 5 ? "..." : ""}\n`;
      });
      
      prompt += `\n`;
    }
  });

  prompt += `\nInstructions:
- Select the best icon for EACH node
- Consider the diagram's overall context and purpose
- Maintain consistency across selections (e.g., if using AWS icons, prefer AWS for all)
- Consider node-specific context when provided
- For nodes with no available icons, you may omit them from your selection
- Return your selections in the required structured format`;

  return prompt;
}
