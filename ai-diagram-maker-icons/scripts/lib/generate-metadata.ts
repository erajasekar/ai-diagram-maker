/**
 * AI metadata generation using Claude API
 * Generates keywords and categories for icons based on their names
 */

interface MetadataGenerationResult {
  keywords: string[];
  category: string;
  suggestedName?: string;
}

/**
 * Generate metadata for an icon using Claude API
 * @param iconName - Name or filename of the icon
 * @returns Generated keywords and category
 */
export async function generateMetadataWithAI(
  iconName: string
): Promise<MetadataGenerationResult> {
  const claudeApiKey = process.env.CLAUDE_API_KEY;

  // If no Claude API key, use fallback heuristic generation
  if (!claudeApiKey) {
    console.warn("No CLAUDE_API_KEY found, using fallback metadata generation");
    return generateMetadataFallback(iconName);
  }

  try {
    // TODO: Implement actual Claude API call when needed
    // For now, use fallback
    return generateMetadataFallback(iconName);
  } catch (error) {
    console.error(`Failed to generate AI metadata for ${iconName}:`, error);
    return generateMetadataFallback(iconName);
  }
}

/**
 * Fallback heuristic metadata generation
 * Used when Claude API is not available
 */
function generateMetadataFallback(iconName: string): MetadataGenerationResult {
  // Clean icon name (remove file extension, special chars)
  const cleanName = iconName
    .replace(/\.(svg|png|jpg|jpeg)$/i, "")
    .replace(/[-_]/g, " ")
    .trim();

  // Extract base keywords from name
  const nameTokens = cleanName
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .filter((t) => t.length <= 30);

  // Add common synonyms based on keywords
  const keywords = new Set(nameTokens);

  // Add synonyms
  if (nameTokens.some((t) => ["db", "database"].includes(t))) {
    keywords.add("database");
    keywords.add("db");
    keywords.add("storage");
    keywords.add("data");
  }

  if (nameTokens.some((t) => ["server", "compute"].includes(t))) {
    keywords.add("server");
    keywords.add("compute");
    keywords.add("instance");
  }

  if (nameTokens.some((t) => ["cloud", "aws", "azure", "gcp"].includes(t))) {
    keywords.add("cloud");
    keywords.add("hosting");
  }

  if (nameTokens.some((t) => ["user", "account", "profile"].includes(t))) {
    keywords.add("user");
    keywords.add("account");
    keywords.add("profile");
  }

  // Determine category based on keywords
  const category = determineCategory(Array.from(keywords));

  const normalizedKeywords = Array.from(keywords)
    .map((k) => k.trim())
    .filter(Boolean)
    .filter((k) => k.length >= 2)
    .filter((k) => k.length <= 30)
    .slice(0, 15); // Limit to 15 keywords

  if (normalizedKeywords.length === 0) {
    normalizedKeywords.push("icon");
  }

  return {
    keywords: normalizedKeywords,
    category,
    suggestedName: cleanName,
  };
}

/**
 * Determine icon category based on keywords
 */
function determineCategory(keywords: string[]): string {
  const keywordSet = new Set(keywords.map((k) => k.toLowerCase()));

  // Category detection rules
  if (
    keywordSet.has("database") ||
    keywordSet.has("db") ||
    keywordSet.has("sql") ||
    keywordSet.has("nosql")
  ) {
    return "database";
  }

  if (
    keywordSet.has("server") ||
    keywordSet.has("compute") ||
    keywordSet.has("instance") ||
    keywordSet.has("vm")
  ) {
    return "server";
  }

  if (
    keywordSet.has("cloud") ||
    keywordSet.has("aws") ||
    keywordSet.has("azure") ||
    keywordSet.has("gcp")
  ) {
    return "cloud";
  }

  if (
    keywordSet.has("user") ||
    keywordSet.has("account") ||
    keywordSet.has("profile") ||
    keywordSet.has("person")
  ) {
    return "user";
  }

  if (
    keywordSet.has("network") ||
    keywordSet.has("internet") ||
    keywordSet.has("connection") ||
    keywordSet.has("router")
  ) {
    return "network";
  }

  if (
    keywordSet.has("business") ||
    keywordSet.has("company") ||
    keywordSet.has("enterprise") ||
    keywordSet.has("organization")
  ) {
    return "business";
  }

  if (
    keywordSet.has("code") ||
    keywordSet.has("dev") ||
    keywordSet.has("development") ||
    keywordSet.has("programming")
  ) {
    return "development";
  }

  // Default category
  return "other";
}
