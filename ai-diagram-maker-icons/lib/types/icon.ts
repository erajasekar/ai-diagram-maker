import { z } from "zod";
import { extractCategoriesFromUrl } from "../utils/category-extractor";

const TERRASTRUCT_DOMAIN = "icons.terrastruct.com";
const TERRASTRUCT_PATH_PATTERN = /^\/(icons|images)\/([^/]+)$/;

export const ICON_CATEGORIES = [
  "arrows",
  "aws",
  "azure",
  "dev",
  "emotions",
  "essentials",
  "gcp",
  "icons",
  "images",
  "infra",
  "social",
  "tech",
] as const;
export type IconCategory = (typeof ICON_CATEGORIES)[number];

export const IconCategorySchema = z.enum(ICON_CATEGORIES);

function isIconCategory(value: unknown): value is IconCategory {
  return (
    typeof value === "string" &&
    (ICON_CATEGORIES as readonly string[]).includes(value)
  );
}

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
    .enum(ICON_CATEGORIES)
    .describe("Primary category (normalized to a constrained enum)"),

  subcategory: z
    .string()
    .max(100, "Subcategory must not exceed 100 characters")
    .optional(),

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
}).transform((icon) => {
  let categoryCandidate: unknown = icon.category;
  let category: IconCategory = isIconCategory(categoryCandidate)
    ? categoryCandidate
    : "icons";
  let subcategory = icon.subcategory;
  let url = icon.url;

  if (icon.storageSource === "terrastruct") {
    try {
      const parsed = new URL(url);
      if (parsed.hostname === TERRASTRUCT_DOMAIN) {
        const match = parsed.pathname.match(TERRASTRUCT_PATH_PATTERN);
        if (match) {
          const root = match[1];
          const file = match[2];
          parsed.pathname = `/${root}%2F${file}`;
          url = parsed.toString();
        }
      }
    } catch {
      url = icon.url;
    }

    const extracted = extractCategoriesFromUrl(url);
    if (isIconCategory(extracted.category)) {
      category = extracted.category;
    }
    if (!subcategory || subcategory.length === 0) {
      subcategory = extracted.subcategory;
    }
  }

  IconCategorySchema.parse(category);

  if (!subcategory || subcategory.length === 0) {
    subcategory = category;
  }

  return {
    ...icon,
    category,
    subcategory,
    url,
  };
});

/**
 * TypeScript type inferred from IconSchema
 */
export type Icon = z.infer<typeof IconSchema>;

/**
 * Storage source types
 */
export type StorageSource = "terrastruct" | "local" | "custom";
