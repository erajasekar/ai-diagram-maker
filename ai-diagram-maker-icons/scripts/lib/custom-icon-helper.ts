/**
 * Custom Icon Helper
 * Utilities for managing custom icons with proper URL structure
 */

import { Icon, IconCategory, ICON_CATEGORIES } from "@/lib/types/icon";
import { generateIconId } from "@/lib/utils/id-generator";
import { promises as fs } from "fs";
import { join, parse } from "path";

export interface CustomIconInput {
  name: string;
  category: IconCategory;
  subcategory?: string;
  filename: string;
  keywords?: string[];
  attribution?: string;
  license?: string;
}

/**
 * Generate URL path for custom icon based on category structure
 */
export function generateCustomIconUrl(
  category: IconCategory,
  filename: string
): string {
  // Normalize filename
  const normalizedFilename = filename
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_.]/g, "");

  return `/icons/${category}/${normalizedFilename}`;
}

/**
 * Generate file path for custom icon in public directory
 */
export function generateCustomIconPath(
  category: IconCategory,
  filename: string
): string {
  const normalizedFilename = filename
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_.]/g, "");

  return join("public", "icons", category, normalizedFilename);
}

/**
 * Create a custom icon metadata object
 */
export function createCustomIcon(input: CustomIconInput): Icon {
  const url = generateCustomIconUrl(
    input.category,
    input.filename
  );

  const icon: Icon = {
    id: generateIconId("custom", input.name),
    name: input.name,
    keywords: input.keywords || [input.name.toLowerCase()],
    category: input.category,
    subcategory: input.subcategory || input.category,
    storageSource: "local",
    url,
    attribution: input.attribution || "AI Diagram Maker",
    license: input.license || "MIT",
    importedAt: new Date().toISOString(),
  };

  return icon;
}

/**
 * Validate that icon file exists at expected path
 */
export async function validateIconFileExists(icon: Icon): Promise<boolean> {
  if (icon.storageSource !== "local") {
    return true; // Skip validation for non-local icons
  }

  try {
    const filePath = join(process.cwd(), "public", icon.url);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Scan public/icons directory and generate metadata for all icons
 */
export async function scanPublicIconsDirectory(): Promise<Icon[]> {
  const icons: Icon[] = [];
  const baseDir = join(process.cwd(), "public", "icons");

  // Scan directory structure: public/icons/{category}/{filename}
  async function scanDir(dir: string, category?: string) {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
          // This is a category directory
          if (!category && ICON_CATEGORIES.includes(entry.name as IconCategory)) {
            await scanDir(fullPath, entry.name);
          }
        } else if (entry.isFile() && category) {
          // Process icon file at category level
          const ext = parse(entry.name).ext.toLowerCase();
          if ([".svg", ".png", ".jpg", ".jpeg"].includes(ext)) {
            const name = parse(entry.name).name
              .replace(/[-_]/g, " ")
              .split(" ")
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ");

            const icon = createCustomIcon({
              name,
              category: category as IconCategory,
              subcategory: category, // Use category as subcategory by default
              filename: entry.name,
              keywords: [name.toLowerCase(), category],
            });

            icons.push(icon);
          }
        }
      }
    } catch (error) {
      // Directory doesn't exist or can't be read
      console.warn(`RAJA: Could not scan directory ${dir}:`, (error as Error).message);
    }
  }

  await scanDir(baseDir);
  return icons;
}

/**
 * Get list of icon files for a category by scanning filesystem
 */
export async function getIconFilesForCategory(
  category: IconCategory
): Promise<string[]> {
  const categoryDir = join(process.cwd(), "public", "icons", category);

  try {
    const entries = await fs.readdir(categoryDir, { withFileTypes: true });
    return entries
      .filter(entry => entry.isFile() && /\.(svg|png|jpg|jpeg)$/i.test(entry.name))
      .map(entry => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Validate icon metadata against filesystem
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export async function validateCustomIcons(icons: Icon[]): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const icon of icons) {
    // Only validate local/custom icons
    if (icon.storageSource !== "local" && icon.storageSource !== "custom") {
      continue;
    }

    // Check if file exists
    const fileExists = await validateIconFileExists(icon);
    if (!fileExists) {
      errors.push(`File not found for icon "${icon.name}" (${icon.id}): ${icon.url}`);
    }

    // Validate category
    if (!ICON_CATEGORIES.includes(icon.category)) {
      errors.push(`Invalid category "${icon.category}" for icon "${icon.name}" (${icon.id})`);
    }

    // Validate URL format
    const expectedUrlPattern = new RegExp(`^/icons/${icon.category}/.+\\.(svg|png|jpg|jpeg)$`);
    if (!expectedUrlPattern.test(icon.url)) {
      warnings.push(
        `Icon "${icon.name}" (${icon.id}) has non-standard URL format: ${icon.url}`
      );
    }

    // Check if keywords are meaningful
    if (icon.keywords.length < 2) {
      warnings.push(`Icon "${icon.name}" (${icon.id}) has very few keywords`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
