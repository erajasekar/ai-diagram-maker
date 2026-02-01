import { createHash } from "crypto";

/**
 * Generate a unique icon ID
 * Format: {source}-{slug}-{hash}
 * 
 * @param source - Storage source (terrastruct, local, custom)
 * @param name - Icon name or filename
 * @returns Unique icon ID
 * 
 * @example
 * generateIconId("terrastruct", "PostgreSQL Database")
 * // => "terrastruct-postgresql-database-7f3a91"
 */
export function generateIconId(source: string, name: string): string {
  // Create slug from name (lowercase, replace spaces/special chars with hyphens)
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens

  // Generate short hash from full name for uniqueness
  const hash = createHash("md5")
    .update(name)
    .digest("hex")
    .substring(0, 6);

  return `${source}-${slug}-${hash}`;
}

/**
 * Validate icon ID format
 * @param id - Icon ID to validate
 * @returns true if ID matches expected format
 */
export function isValidIconId(id: string): boolean {
  return /^[a-z0-9-]+$/.test(id);
}
