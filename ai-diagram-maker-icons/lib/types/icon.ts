import { z } from "zod";

/**
 * Icon entity schema with Zod validation
 * Represents a visual graphic that can be inserted into diagrams
 */
export const IconSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9-]+$/, "ID must contain only lowercase letters, numbers, and hyphens")
    .describe("Unique identifier (format: {source}-{slug}-{hash})"),
  
  name: z
    .string()
    .min(1, "Name must be at least 1 character")
    .max(100, "Name must not exceed 100 characters")
    .describe("Human-readable display name"),
  
  keywords: z
    .array(
      z.string().min(2, "Keyword must be at least 2 characters").max(30, "Keyword must not exceed 30 characters")
    )
    .min(1, "At least one keyword is required")
    .max(50, "Maximum 50 keywords allowed")
    .describe("Search terms including synonyms"),
  
  category: z
    .string()
    .min(1, "Category is required")
    .max(50, "Category must not exceed 50 characters")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Category must be lowercase alphanumeric with hyphens")
    .describe("Primary category (e.g., aws, azure, gcp, dev, tech, infra, arrows)"),
  
  subcategory: z
    .string()
    .min(1, "Subcategory is required")
    .max(100, "Subcategory must not exceed 100 characters")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Subcategory must be lowercase alphanumeric with hyphens")
    .describe("Detailed subcategory (e.g., aws-analytics, aws-compute, dev-docker, arrows-curved)"),
  
  storageSource: z
    .enum(["terrastruct", "local", "custom"])
    .describe("Indicates where icon is stored"),
  
  url: z
    .string()
    .refine((val) => val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/"), {
      message: "URL must be a valid HTTP(S) URL or relative path",
    })
    .describe("Icon file URL (CDN for Terrastruct, local path for custom)"),
  
  attribution: z
    .string()
    .min(1, "Attribution is required")
    .max(200, "Attribution must not exceed 200 characters")
    .describe("Attribution text"),
  
  license: z
    .string()
    .min(1, "License is required")
    .max(50, "License must not exceed 50 characters")
    .describe("License type"),
  
  importedAt: z
    .string()
    .datetime({ message: "Must be a valid ISO 8601 datetime" })
    .describe("When icon was imported"),
});

/**
 * TypeScript type inferred from IconSchema
 */
export type Icon = z.infer<typeof IconSchema>;

/**
 * Storage source types
 */
export type StorageSource = "terrastruct" | "local" | "custom";
