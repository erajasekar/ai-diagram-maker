/**
 * Icon categorization logic
 * Assigns categories to icons based on keywords and metadata
 */

import type { Icon, IconCategory } from "@/lib/types/icon";

/**
 * Assign category to an icon based on its keywords and name
 * @param icon - Icon to categorize
 * @returns Category name
 */
export function assignCategory(icon: Partial<Icon>): IconCategory {
  const keywords = (icon.keywords || []).map((k) => k.toLowerCase());
  const name = (icon.name || "").toLowerCase();
  const allTokens = [...keywords, ...name.split(/\s+/)];

  return determineCategoryFromTokens(allTokens);
}

/**
 * Determine category from a list of tokens
 */
function determineCategoryFromTokens(tokens: string[]): IconCategory {
  const tokenSet = new Set(tokens);

  // Database category -> infra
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
    return "infra";
  }

  // Server category -> infra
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
    return "infra";
  }

  // Cloud category -> check specific provider
  if (hasAnyToken(tokenSet, ["aws", "amazon", "s3", "ec2", "lambda", "cloudfront"])) {
    return "aws";
  }
  if (hasAnyToken(tokenSet, ["azure", "microsoft"])) {
    return "azure";
  }
  if (hasAnyToken(tokenSet, ["gcp", "google"])) {
    return "gcp";
  }
  if (hasAnyToken(tokenSet, ["cloud"])) {
    return "infra";
  }

  // User category -> essentials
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
    return "essentials";
  }

  // Network category -> infra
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
    return "infra";
  }

  // Business category -> essentials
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
    return "essentials";
  }

  // Development category -> dev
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
    return "dev";
  }

  // Security category -> essentials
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
    return "essentials";
  }

  // Default category
  return "icons";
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
export function categorizeIcons(icons: Partial<Icon>[]): Array<Partial<Icon> & { category: IconCategory }> {
  return icons.map((icon) => ({
    ...icon,
    category: assignCategory(icon),
  }));
}
