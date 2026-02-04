/**
 * Manual metadata override support
 * Allows manual customization of icon metadata
 */

import { fileExists, readJsonFile } from "@/lib/utils/file-operations";
import type { Icon, IconCategory } from "@/lib/types/icon";

/**
 * Metadata override structure
 */
export interface MetadataOverride {
  name?: string;
  keywords?: string[];
  category?: IconCategory;
  attribution?: string;
  license?: string;
}

/**
 * Override file structure
 * Maps icon IDs or filenames to metadata overrides
 */
export type MetadataOverridesFile = Record<string, MetadataOverride>;

/**
 * Load metadata overrides from a JSON file
 * @param filePath - Path to overrides file (default: data/metadata-overrides.json)
 * @returns Map of icon ID/filename to metadata override
 */
export async function loadMetadataOverrides(
  filePath = "data/metadata-overrides.json"
): Promise<Map<string, MetadataOverride>> {
  const overrideMap = new Map<string, MetadataOverride>();

  if (!(await fileExists(filePath))) {
    return overrideMap;
  }

  try {
    const overrides = await readJsonFile<MetadataOverridesFile>(filePath);

    for (const [key, override] of Object.entries(overrides)) {
      overrideMap.set(key, override);
    }

    console.log(`✓ Loaded ${overrideMap.size} metadata overrides from ${filePath}`);
  } catch (error) {
    console.warn(`Could not load metadata overrides from ${filePath}:`, error);
  }

  return overrideMap;
}

/**
 * Apply metadata overrides to an icon
 * @param icon - Icon to apply overrides to
 * @param overrides - Map of overrides
 * @returns Icon with overrides applied
 */
export function applyMetadataOverrides(
  icon: Icon,
  overrides: Map<string, MetadataOverride>
): Icon {
  const override = overrides.get(icon.id);

  if (!override) {
    return icon;
  }

  return {
    ...icon,
    ...(override.name && { name: override.name }),
    ...(override.keywords && { keywords: override.keywords }),
    ...(override.category && { category: override.category }),
    ...(override.attribution && { attribution: override.attribution }),
    ...(override.license && { license: override.license }),
  };
}

/**
 * Apply metadata overrides to an array of icons
 */
export function applyMetadataOverridesToBatch(
  icons: Icon[],
  overrides: Map<string, MetadataOverride>
): Icon[] {
  return icons.map((icon) => applyMetadataOverrides(icon, overrides));
}

/**
 * Example metadata-overrides.json file:
 * 
 * {
 *   "terrastruct-postgres-7f3a91": {
 *     "name": "PostgreSQL Database",
 *     "keywords": ["postgres", "postgresql", "database", "sql", "relational"],
 *     "category": "database"
 *   },
 *   "custom-logo-abc123": {
 *     "name": "Company Logo",
 *     "keywords": ["logo", "brand", "company"],
 *     "category": "business",
 *     "license": "Proprietary"
 *   }
 * }
 */
