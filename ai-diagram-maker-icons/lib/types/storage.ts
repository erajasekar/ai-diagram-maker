import { z } from "zod";
import { IconSchema } from "./icon";
import { CategorySchema } from "./api";

/**
 * Icons data file schema
 * Structure for icons-{source}.json files
 */
export const IconsDataFileSchema = z.object({
  version: z
    .string()
    .describe("Schema version"),
  
  source: z
    .string()
    .describe("Source identifier (e.g., 'terrastruct', 'custom')"),
  
  generatedAt: z
    .string()
    .datetime({ message: "Must be a valid ISO 8601 datetime" })
    .describe("ISO timestamp of last generation"),
  
  iconCount: z
    .number()
    .int()
    .min(0)
    .describe("Number of icons in this file"),
  
  icons: z
    .array(IconSchema)
    .describe("Array of icons from this source"),
});

export type IconsDataFile = z.infer<typeof IconsDataFileSchema>;

/**
 * Categories data file schema
 * Structure for categories.json file
 */
export const CategoriesDataFileSchema = z.object({
  version: z
    .string()
    .describe("Schema version"),
  
  categories: z
    .array(CategorySchema)
    .describe("Array of all categories"),
});

export type CategoriesDataFile = z.infer<typeof CategoriesDataFileSchema>;
