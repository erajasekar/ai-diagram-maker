import { expect } from "vitest";
import type { Icon } from "../../lib/types/icon";
import type { SearchResult } from "../../lib/types/api";

/**
 * Assert that a search result has the correct structure
 */
export const assertSearchResultStructure = (result: SearchResult): void => {
  expect(result).toHaveProperty("icons");
  expect(result).toHaveProperty("total");
  expect(result).toHaveProperty("query");
  expect(result).toHaveProperty("took");

  expect(Array.isArray(result.icons)).toBe(true);
  expect(typeof result.total).toBe("number");
  expect(typeof result.query).toBe("string");
  expect(typeof result.took).toBe("number");
};

/**
 * Assert that an icon has all required fields
 */
export const assertIconStructure = (icon: Icon): void => {
  expect(icon).toHaveProperty("id");
  expect(icon).toHaveProperty("name");
  expect(icon).toHaveProperty("keywords");
  expect(icon).toHaveProperty("category");
  expect(icon).toHaveProperty("storageSource");
  expect(icon).toHaveProperty("url");
  expect(icon).toHaveProperty("attribution");
  expect(icon).toHaveProperty("license");
  expect(icon).toHaveProperty("importedAt");
};

/**
 * Assert that all icons match a specific category
 */
export const assertIconsMatchCategory = (
  icons: Icon[],
  category: string
): void => {
  expect(icons).toBeDefined();
  expect(Array.isArray(icons)).toBe(true);
  icons.forEach((icon) => {
    expect(icon.category).toBe(category);
  });
};

/**
 * Assert that all icons match a specific source
 */
export const assertIconsMatchSource = (icons: Icon[], source: string): void => {
  expect(icons).toBeDefined();
  expect(Array.isArray(icons)).toBe(true);
  icons.forEach((icon) => {
    expect(icon.storageSource).toBe(source);
  });
};

/**
 * Assert that icons contain a query term in name, keywords, or subcategory
 */
export const assertIconsMatchQuery = (icons: Icon[], query: string): void => {
  expect(icons).toBeDefined();
  expect(Array.isArray(icons)).toBe(true);
  const lowerQuery = query.toLowerCase();
  icons.forEach((icon) => {
    const hasMatch =
      icon.name.toLowerCase().includes(lowerQuery) ||
      icon.keywords.some((k) => k.toLowerCase().includes(lowerQuery)) ||
      icon.subcategory?.toLowerCase().includes(lowerQuery);
    expect(hasMatch).toBe(true);
  });
};

/**
 * Assert that no icons match a specific category
 */
export const assertNoIconsMatchCategory = (
  icons: Icon[],
  category: string
): void => {
  expect(icons).toBeDefined();
  expect(Array.isArray(icons)).toBe(true);
  const hasCategory = icons.some((icon) => icon.category === category);
  expect(hasCategory).toBe(false);
};

/**
 * Assert that no icons match a specific source
 */
export const assertNoIconsMatchSource = (
  icons: Icon[],
  source: string
): void => {
  expect(icons).toBeDefined();
  expect(Array.isArray(icons)).toBe(true);
  const hasSource = icons.some((icon) => icon.storageSource === source);
  expect(hasSource).toBe(false);
};

/**
 * Assert that search result respects pagination limits
 */
export const assertPaginationLimits = (
  result: SearchResult,
  limit: number
): void => {
  expect(result.icons.length).toBeLessThanOrEqual(limit);
};

/**
 * Assert that search completes within performance threshold
 */
export const assertSearchPerformance = (
  result: SearchResult,
  maxMs: number = 100
): void => {
  expect(result.took).toBeLessThan(maxMs);
  expect(result.took).toBeGreaterThanOrEqual(0);
};
