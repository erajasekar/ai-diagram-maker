import type { Icon } from "../../lib/types/icon";

/**
 * Mock icon data for testing
 * Covers various categories, sources, and use cases
 */
export const mockIcons: Icon[] = [
  {
    id: "terrastruct-aws-dynamodb-abc123",
    name: "AWS DynamoDB",
    keywords: ["database", "dynamodb", "aws", "nosql", "table"],
    category: "aws",
    subcategory: "database",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws%2Fdynamodb.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-aws-rds-def456",
    name: "AWS RDS",
    keywords: ["database", "rds", "aws", "sql", "relational"],
    category: "aws",
    subcategory: "database",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws%2Frds.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-aws-lambda-ghi789",
    name: "AWS Lambda",
    keywords: ["lambda", "aws", "serverless", "compute", "function"],
    category: "aws",
    subcategory: "compute",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws%2Flambda.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-azure-database-jkl012",
    name: "Azure SQL Database",
    keywords: ["database", "azure", "sql", "cloud"],
    category: "azure",
    subcategory: "database",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/azure%2Fdatabase.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-gcp-database-mno345",
    name: "GCP Cloud SQL",
    keywords: ["database", "gcp", "cloud", "sql"],
    category: "gcp",
    subcategory: "database",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/gcp%2Fdatabase.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "custom-github-pqr678",
    name: "GitHub",
    keywords: ["github", "git", "version-control", "repository"],
    category: "dev",
    subcategory: "version-control",
    storageSource: "custom",
    url: "/icons/github.svg",
    attribution: "Custom",
    license: "CC0",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-github-stu901",
    name: "GitHub Icon",
    keywords: ["github", "git", "social", "code"],
    category: "social",
    subcategory: "social",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/social%2Fgithub.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-slack-vwx234",
    name: "Slack",
    keywords: ["slack", "chat", "messaging", "collaboration"],
    category: "tools",
    subcategory: "companies",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/dev%2Fslack.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "terrastruct-stripe-xyz567",
    name: "Stripe",
    keywords: ["stripe", "payment", "billing", "finance"],
    category: "tools",
    subcategory: "companies",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/dev%2Fstripe.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2024-01-01T00:00:00.000Z",
  },
];

/**
 * Helper to get mock icons by category
 */
export const getMockIconsByCategory = (category: string): Icon[] => {
  return mockIcons.filter((icon) => icon.category === category);
};

/**
 * Helper to get mock icons by source
 */
export const getMockIconsBySource = (source: string): Icon[] => {
  return mockIcons.filter((icon) => icon.storageSource === source);
};

/**
 * Helper to get mock icons matching a query
 */
export const getMockIconsMatchingQuery = (query: string): Icon[] => {
  const lowerQuery = query.toLowerCase();
  return mockIcons.filter(
    (icon) =>
      icon.name.toLowerCase().includes(lowerQuery) ||
      icon.keywords.some((k) => k.toLowerCase().includes(lowerQuery)) ||
      icon.subcategory?.toLowerCase().includes(lowerQuery)
  );
};
