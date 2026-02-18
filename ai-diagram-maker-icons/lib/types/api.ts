import { z } from "zod";
import { IconSchema } from "./icon";
import { IconCategorySchema } from "./icon";

/**
 * Search request schema
 * Represents a POST request body to search for icons
 * 
 * Note: subcategory is NOT a filter - it's used for fuzzy search matching only
 */
export const SearchRequestSchema = z.object({
  query: z
    .string()
    .min(1, "Query must be at least 1 character")
    .max(200, "Query must not exceed 200 characters")
    .describe("Search query string (searches name, keywords, and subcategory)"),

  category: IconCategorySchema
    .optional()
    .describe("Filter by category (e.g., aws, azure, dev)"),

  source: z
    .enum(["terrastruct", "local"])
    .optional()
    .describe("Filter by storage source"),

  limit: z
    .number()
    .int()
    .min(1, "Limit must be at least 1")
    .max(100, "Limit must not exceed 100")
    .default(20)
    .describe("Maximum results to return"),

  offset: z
    .number()
    .int()
    .min(0, "Offset must be non-negative")
    .default(0)
    .optional()
    .describe("Pagination offset (future use)"),
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;

/**
 * Search result schema
 * Represents the output of an icon search
 */
export const SearchResultSchema = z.object({
  icons: z
    .array(IconSchema)
    .describe("Array of matched Icon entities"),

  total: z
    .number()
    .int()
    .min(0)
    .describe("Total number of matches (for pagination)"),

  query: z
    .string()
    .describe("Original search query"),

  took: z
    .number()
    .min(0)
    .describe("Search execution time in milliseconds"),
});

export type SearchResult = z.infer<typeof SearchResultSchema>;

/**
 * Batch node schema
 * Represents a single node in a batch smart search request
 * Context is optional and must be single-level key-value pairs only
 */
export const BatchNodeSchema = z.object({
  id: z
    .string()
    .min(1, "Node ID must be at least 1 character")
    .max(100, "Node ID must not exceed 100 characters")
    .describe("Unique identifier for the node in the diagram"),

  label: z
    .string()
    .min(1, "Label must be at least 1 character")
    .max(200, "Label must not exceed 200 characters")
    .describe("Search label for the node (used to find matching icons)"),

  context: z
    .record(z.union([z.string(), z.number(), z.boolean()]))
    .optional()
    .describe("Optional single-level context for this node (e.g., role, region, port)"),
});

export type BatchNode = z.infer<typeof BatchNodeSchema>;

/**
 * Diagram context schema
 * Single-level key-value pairs providing overall diagram context
 */
export const DiagramContextSchema = z
  .record(z.union([z.string(), z.number(), z.boolean()]))
  .optional()
  .describe("Optional single-level diagram context (e.g., title, type, platform, environment)");

export type DiagramContext = z.infer<typeof DiagramContextSchema>;

/**
 * Batch smart search request schema
 * Request to search for icons for multiple nodes in a single call
 */
export const BatchSmartSearchRequestSchema = z.object({
  nodes: z
    .array(BatchNodeSchema)
    .min(1, "At least one node is required")
    .max(50, "Maximum 50 nodes allowed per batch")
    .describe("Array of nodes to find icons for"),

  diagramContext: DiagramContextSchema,

  topK: z
    .number()
    .int()
    .min(1, "topK must be at least 1")
    .max(20, "topK must not exceed 20")
    .default(10)
    .optional()
    .describe("Number of top results to fetch per node before LLM selection"),

  category: IconCategorySchema
    .optional()
    .describe("Filter by category (e.g., aws, azure, dev)"),

  source: z
    .enum(["terrastruct", "local"])
    .optional()
    .describe("Filter by storage source"),
});

export type BatchSmartSearchRequest = z.infer<typeof BatchSmartSearchRequestSchema>;

/**
 * Node icon result schema
 * Represents the selected icon for a single node
 */
export const NodeIconResultSchema = z.object({
  iconUrl: z
    .string()
    .url()
    .describe("Full URL to the icon image"),

  iconName: z
    .string()
    .describe("Human-readable name of the icon"),

  nodeLabel: z
    .string()
    .describe("Original label of the node"),

  iconId: z
    .string()
    .optional()
    .describe("Icon ID for reference"),
});

export type NodeIconResult = z.infer<typeof NodeIconResultSchema>;

/**
 * Failed node schema
 * Represents a node that failed to get an icon
 */
export const FailedNodeSchema = z.object({
  nodeId: z
    .string()
    .describe("ID of the node that failed"),

  nodeLabel: z
    .string()
    .describe("Label of the node that failed"),

  reason: z
    .string()
    .describe("Reason for failure"),
});

export type FailedNode = z.infer<typeof FailedNodeSchema>;

/**
 * Batch smart search result schema
 * Response containing icon selections for multiple nodes
 */
export const BatchSmartSearchResultSchema = z.object({
  results: z
    .record(NodeIconResultSchema)
    .describe("Map of node IDs to their selected icons"),

  failedNodes: z
    .array(FailedNodeSchema)
    .optional()
    .describe("List of nodes that failed with reasons"),

  metadata: z.object({
    totalNodes: z
      .number()
      .int()
      .min(0)
      .describe("Total number of nodes in the request"),

    successCount: z
      .number()
      .int()
      .min(0)
      .describe("Number of nodes that successfully got icons"),

    llmProvider: z
      .string()
      .optional()
      .describe("LLM provider used for icon selection"),

    executionTimeMs: z
      .number()
      .min(0)
      .describe("Total execution time in milliseconds"),

    searchTimeMs: z
      .number()
      .min(0)
      .optional()
      .describe("Time spent on icon searches in milliseconds"),

    llmTimeMs: z
      .number()
      .min(0)
      .optional()
      .describe("Time spent on LLM selection in milliseconds"),
  }),
});

export type BatchSmartSearchResult = z.infer<typeof BatchSmartSearchResultSchema>;

/**
 * Subcategory schema
 * Represents a subcategory within a category
 */
export const SubcategorySchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Subcategory ID must be lowercase kebab-case")
    .describe("Subcategory identifier"),

  name: z
    .string()
    .min(1)
    .max(100)
    .describe("Human-readable display name"),

  iconCount: z
    .number()
    .int()
    .min(0)
    .describe("Number of icons in this subcategory"),
});

export type Subcategory = z.infer<typeof SubcategorySchema>;

/**
 * Category schema
 * Represents a classification grouping for icons
 */
export const CategorySchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Category ID must be lowercase kebab-case")
    .describe("Category identifier"),

  name: z
    .string()
    .min(1)
    .max(50)
    .describe("Human-readable display name"),

  iconCount: z
    .number()
    .int()
    .min(0)
    .describe("Number of icons in this category"),

  subcategories: z
    .array(SubcategorySchema)
    .optional()
    .describe("Optional array of subcategories within this category"),
});

export type Category = z.infer<typeof CategorySchema>;

/**
 * Minimal icon schema
 * Represents a minimal icon for category filter responses
 * Only includes essential fields: name, subcategory, url, storageSource
 */
export const MinimalIconSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(100)
    .describe("Human-readable display name"),

  subcategory: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Subcategory must be lowercase kebab-case")
    .optional()
    .describe("Detailed subcategory (lowercase kebab-case)"),

  url: z
    .string()
    .url()
    .describe("Icon file URL (CDN or local path)"),

  storageSource: z
    .enum(["terrastruct", "local"])
    .describe("Indicates where icon is stored"),
});

export type MinimalIcon = z.infer<typeof MinimalIconSchema>;

/**
 * Category filter result schema
 * Response from GET /api/v1/icons/category/{category}
 */
export const CategoryFilterResultSchema = z.object({
  icons: z
    .array(MinimalIconSchema)
    .describe("Array of minimal icon entities"),

  category: z
    .string()
    .describe("Requested category"),

  subcategory: z
    .string()
    .optional()
    .describe("Optional subcategory filter"),

  total: z
    .number()
    .int()
    .min(0)
    .describe("Total number of matches"),

  limit: z
    .number()
    .int()
    .min(1)
    .describe("Number of results per page"),

  offset: z
    .number()
    .int()
    .min(0)
    .describe("Number of results skipped"),
});

export type CategoryFilterResult = z.infer<typeof CategoryFilterResultSchema>;

/**
 * Category list result schema
 * Response from GET /api/v1/icons/categories
 */
export const CategoryListResultSchema = z.object({
  categories: z
    .array(CategorySchema)
    .describe("Array of categories"),

  total: z
    .number()
    .int()
    .min(0)
    .describe("Total number of categories"),
});

export type CategoryListResult = z.infer<typeof CategoryListResultSchema>;

/**
 * API error schema
 * Standardized error response format
 */
export const ApiErrorSchema = z.object({
  error: z
    .enum(["UNAUTHORIZED", "NOT_FOUND", "INVALID_REQUEST", "INTERNAL_ERROR"])
    .describe("Error code"),

  message: z
    .string()
    .describe("Human-readable error message"),

  details: z
    .record(z.any())
    .optional()
    .describe("Additional error context"),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

/**
 * Error codes enum for type safety
 */
export enum ErrorCode {
  UNAUTHORIZED = "UNAUTHORIZED",
  NOT_FOUND = "NOT_FOUND",
  INVALID_REQUEST = "INVALID_REQUEST",
  INTERNAL_ERROR = "INTERNAL_ERROR",
}
