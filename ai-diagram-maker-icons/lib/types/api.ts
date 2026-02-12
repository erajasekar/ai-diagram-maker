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
 * Smart search request schema
 * Extends SearchRequest with AI-powered selection features
 * 
 * Adds context object for LLM-based icon selection and topK parameter
 * to control how many initial results to fetch before LLM selection
 */
export const SmartSearchRequestSchema = SearchRequestSchema.extend({
  context: z
    .record(z.any())
    .optional()
    .describe("Free-form context object for LLM selection (e.g., diagramTitle, parentNode, etc.)"),

  topK: z
    .number()
    .int()
    .min(1, "topK must be at least 1")
    .max(20, "topK must not exceed 20")
    .default(10)
    .optional()
    .describe("Number of top results to fetch before LLM selection"),
});

// Make limit and offset truly optional in TypeScript type
export type SmartSearchRequest = Omit<z.infer<typeof SmartSearchRequestSchema>, 'limit' | 'offset'> & {
  limit?: number;
  offset?: number;
};

/**
 * Smart search result schema
 * Extends SearchResult with LLM provider information
 */
export const SmartSearchResultSchema = SearchResultSchema.extend({
  llmProvider: z
    .string()
    .optional()
    .describe("LLM provider used for icon selection (e.g., 'Anthropic Claude 3.5 Sonnet', 'OpenAI GPT-4')"),
});

export type SmartSearchResult = z.infer<typeof SmartSearchResultSchema>;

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
