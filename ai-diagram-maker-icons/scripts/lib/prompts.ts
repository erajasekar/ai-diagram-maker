/**
 * AI Prompts for icon metadata generation
 * Centralized location for all LLM prompts used in the icon import process
 */

/**
 * System prompt for icon metadata generation
 * Focuses on generating searchable keywords for Fuse.js search
 */
export const METADATA_GENERATION_SYSTEM_PROMPT = `You are an expert at generating searchable keywords for icons and visual assets used in technical diagrams.

Your task is to generate concise, high-quality searchable keywords that help users find icons quickly when searching.

Guidelines for keywords:
1. Generate 3-6 high-quality keywords (focused and relevant)
2. Include the exact icon name/technology (e.g., "postgresql", "kubernetes")
3. Include the most common abbreviation if applicable (e.g., "k8s" for Kubernetes, "db" for database)
4. Include 1-2 related concepts or synonyms (e.g., for Redis: "cache", "database")
5. Include the category/domain (e.g., "database", "cloud", "container")
6. All keywords must be lowercase
7. No duplicates
8. Prioritize the most important and searchable terms only
9. Think about what users would most commonly type when searching for this icon

Focus on quality over quantity - select only the most relevant and frequently searched terms.`;

/**
 * Generate the user prompt for a specific icon
 * @param iconName - The name of the icon to generate metadata for
 * @param context - Optional context (URL, source, etc.)
 */
export function buildMetadataGenerationPrompt(
  iconName: string,
  context?: {
    url?: string;
    source?: string;
    existingCategory?: string;
  }
): string {
  let prompt = `Generate metadata for this icon:\n\nIcon Name: ${iconName}`;

  if (context?.source) {
    prompt += `\nSource: ${context.source}`;
  }

  if (context?.url) {
    prompt += `\nURL: ${context.url}`;
  }

  if (context?.existingCategory) {
    prompt += `\nSuggested Category: ${context.existingCategory}`;
  }

  prompt += `\n\nGenerate comprehensive keywords that would help users find this icon when searching.`;

  return prompt;
}

/**
 * Example prompts for testing
 */
export const EXAMPLE_PROMPTS = {
  database: buildMetadataGenerationPrompt("PostgreSQL", {
    source: "terrastruct",
    existingCategory: "database",
  }),
  cloud: buildMetadataGenerationPrompt("AWS Lambda", {
    source: "terrastruct",
    existingCategory: "cloud",
  }),
  simple: buildMetadataGenerationPrompt("arrow-right"),
  complex: buildMetadataGenerationPrompt("Kubernetes Cluster", {
    source: "terrastruct",
    url: "https://icons.terrastruct.com/dev/kubernetes.svg",
  }),
};
