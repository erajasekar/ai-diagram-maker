/**
 * Icon categorization logic
 * Assigns categories to icons based on keywords and metadata
 */

import type { Icon } from "@/lib/types/icon";

/**
 * Assign category to an icon based on its keywords and name
 * @param icon - Icon to categorize
 * @returns Category name
 */
export function assignCategory(icon: Partial<Icon>): string {
  const keywords = (icon.keywords || []).map((k) => k.toLowerCase());
  const name = (icon.name || "").toLowerCase();
  const allTokens = [...keywords, ...name.split(/\s+/)];

  return determineCategoryFromTokens(allTokens);
}

/**
 * Determine category from a list of tokens
 */
function determineCategoryFromTokens(tokens: string[]): string {
  const tokenSet = new Set(tokens);

  // Database category
  if (
    hasAnyToken(tokenSet, [
      "database",
      "db",
      "sql",
      "nosql",
      "mysql",
      "postgres",
      "postgresql",
      "mongodb",
      "redis",
      "elasticsearch",
      "cassandra",
      "oracle",
      "mariadb",
    ])
  ) {
    return "database";
  }

  // Server category
  if (
    hasAnyToken(tokenSet, [
      "server",
      "compute",
      "instance",
      "vm",
      "virtual",
      "machine",
      "host",
      "node",
    ])
  ) {
    return "server";
  }

  // Cloud category
  if (
    hasAnyToken(tokenSet, [
      "cloud",
      "aws",
      "azure",
      "gcp",
      "google",
      "amazon",
      "microsoft",
      "s3",
      "ec2",
      "lambda",
      "cloudfront",
    ])
  ) {
    return "cloud";
  }

  // User category
  if (
    hasAnyToken(tokenSet, [
      "user",
      "account",
      "profile",
      "person",
      "people",
      "team",
      "member",
      "customer",
    ])
  ) {
    return "user";
  }

  // Network category
  if (
    hasAnyToken(tokenSet, [
      "network",
      "internet",
      "connection",
      "router",
      "switch",
      "firewall",
      "vpn",
      "dns",
      "load",
      "balancer",
    ])
  ) {
    return "network";
  }

  // Business category
  if (
    hasAnyToken(tokenSet, [
      "business",
      "company",
      "enterprise",
      "organization",
      "corporate",
      "office",
      "building",
    ])
  ) {
    return "business";
  }

  // Development category
  if (
    hasAnyToken(tokenSet, [
      "code",
      "dev",
      "development",
      "programming",
      "developer",
      "git",
      "github",
      "gitlab",
      "ci",
      "cd",
      "deployment",
    ])
  ) {
    return "development";
  }

  // Security category
  if (
    hasAnyToken(tokenSet, [
      "security",
      "secure",
      "lock",
      "key",
      "certificate",
      "ssl",
      "tls",
      "auth",
      "authentication",
      "authorization",
    ])
  ) {
    return "security";
  }

  // Default category
  return "other";
}

/**
 * Check if set has any of the specified tokens
 */
function hasAnyToken(tokenSet: Set<string>, tokens: string[]): boolean {
  return tokens.some((token) => tokenSet.has(token));
}

/**
 * Batch categorize multiple icons
 * @param icons - Array of icons to categorize
 * @returns Icons with assigned categories
 */
export function categorizeIcons(icons: Partial<Icon>[]): Array<Partial<Icon> & { category: string }> {
  return icons.map((icon) => ({
    ...icon,
    category: assignCategory(icon),
  }));
}
