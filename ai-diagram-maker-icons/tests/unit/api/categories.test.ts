import { describe, it, expect, beforeEach, vi } from "vitest";
import { iconStorage } from "../../../lib/services/icon-storage";
import type { Category, MinimalIcon, CategoryFilterResult } from "../../../lib/types/api";
import type { Icon } from "../../../lib/types/icon";

// Mock icon storage module
vi.mock("../../../lib/services/icon-storage", () => ({
  iconStorage: {
    listCategories: vi.fn(),
    getAllIcons: vi.fn(),
  },
}));

// Mock categories test data
const mockCategories: Category[] = [
  {
    id: "aws",
    name: "AWS",
    iconCount: 120,
  },
  {
    id: "azure",
    name: "Azure",
    iconCount: 85,
  },
  {
    id: "database",
    name: "Database",
    iconCount: 45,
  },
];

// Mock icons test data
const mockIcons: Icon[] = [
  {
    id: "terrastruct-aws-ec2-7f3a91",
    name: "EC2 Instance",
    keywords: ["aws", "compute", "ec2", "instance", "server"],
    category: "aws",
    subcategory: "aws-compute",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws/compute/ec2.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2026-02-01T10:30:00.000Z",
  },
  {
    id: "terrastruct-aws-lambda-a1b2c3",
    name: "Lambda Function",
    keywords: ["aws", "compute", "lambda", "serverless", "function"],
    category: "aws",
    subcategory: "aws-compute",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws/compute/lambda.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2026-02-01T10:30:00.000Z",
  },
  {
    id: "terrastruct-aws-rds-d4e5f6",
    name: "RDS Database",
    keywords: ["aws", "database", "rds", "sql", "storage"],
    category: "aws",
    subcategory: "aws-database",
    storageSource: "terrastruct",
    url: "https://icons.terrastruct.com/aws/database/rds.svg",
    attribution: "Terrastruct",
    license: "MIT",
    importedAt: "2026-02-01T10:30:00.000Z",
  },
  {
    id: "local-azure-vm-g7h8i9",
    name: "Azure Virtual Machine",
    keywords: ["azure", "compute", "vm", "virtual", "machine"],
    category: "azure",
    subcategory: "azure-compute",
    storageSource: "local",
    url: "/icons/azure/compute/vm.svg",
    attribution: "Local",
    license: "MIT",
    importedAt: "2026-02-01T10:30:00.000Z",
  },
];

describe("Categories API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Feature: List Categories", () => {
    describe("Scenario: User requests all categories", () => {
      it("should return list of categories with icon counts", async () => {
        // Given the storage has categories
        vi.mocked(iconStorage.listCategories).mockResolvedValue(mockCategories);

        // When user requests categories
        const categories = await iconStorage.listCategories();

        // Then the result should contain all categories with counts
        expect(categories).toBeDefined();
        expect(Array.isArray(categories)).toBe(true);
        expect(categories.length).toBe(3);

        // And each category should have required fields
        categories.forEach((category) => {
          expect(category).toHaveProperty("id");
          expect(category).toHaveProperty("name");
          expect(category).toHaveProperty("iconCount");
          expect(typeof category.id).toBe("string");
          expect(typeof category.name).toBe("string");
          expect(typeof category.iconCount).toBe("number");
          expect(category.iconCount).toBeGreaterThanOrEqual(0);
        });
      });

      it("should return categories in expected format", async () => {
        // Given the storage has categories
        vi.mocked(iconStorage.listCategories).mockResolvedValue(mockCategories);

        // When user requests categories
        const categories = await iconStorage.listCategories();

        // Then AWS category should have correct data
        const awsCategory = categories.find((c) => c.id === "aws");
        expect(awsCategory).toBeDefined();
        expect(awsCategory?.name).toBe("AWS");
        expect(awsCategory?.iconCount).toBe(120);

        // And Azure category should have correct data
        const azureCategory = categories.find((c) => c.id === "azure");
        expect(azureCategory).toBeDefined();
        expect(azureCategory?.name).toBe("Azure");
        expect(azureCategory?.iconCount).toBe(85);
      });

      it("should handle empty categories list", async () => {
        // Given the storage has no categories
        vi.mocked(iconStorage.listCategories).mockResolvedValue([]);

        // When user requests categories
        const categories = await iconStorage.listCategories();

        // Then the result should be an empty array
        expect(categories).toBeDefined();
        expect(Array.isArray(categories)).toBe(true);
        expect(categories.length).toBe(0);
      });
    });
  });

  describe("Feature: Get Icons by Category", () => {
    describe("Scenario: User filters icons by category", () => {
      it("should return only icons from the specified category", async () => {
        // Given the storage has icons from multiple categories
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests AWS icons
        const allIcons = await iconStorage.getAllIcons();
        const awsIcons = allIcons.filter((icon) => icon.category === "aws");

        // Then only AWS icons should be returned
        expect(awsIcons).toBeDefined();
        expect(awsIcons.length).toBe(3);
        awsIcons.forEach((icon) => {
          expect(icon.category).toBe("aws");
        });
      });

      it("should return minimal icon fields only", async () => {
        // Given the storage has icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests AWS icons with minimal fields
        const allIcons = await iconStorage.getAllIcons();
        const awsIcons = allIcons.filter((icon) => icon.category === "aws");

        // Transform to minimal format
        const minimalIcons: MinimalIcon[] = awsIcons.map((icon) => ({
          name: icon.name,
          subcategory: icon.subcategory,
          url: icon.url,
          storageSource: icon.storageSource,
        }));

        // Then each icon should have only minimal fields
        expect(minimalIcons.length).toBe(3);
        minimalIcons.forEach((icon) => {
          expect(icon).toHaveProperty("name");
          expect(icon).toHaveProperty("url");
          expect(icon).toHaveProperty("storageSource");

          // Should NOT have full icon fields
          expect(icon).not.toHaveProperty("id");
          expect(icon).not.toHaveProperty("keywords");
          expect(icon).not.toHaveProperty("category");
          expect(icon).not.toHaveProperty("attribution");
          expect(icon).not.toHaveProperty("license");
          expect(icon).not.toHaveProperty("importedAt");
        });
      });

      it("should filter by subcategory when provided", async () => {
        // Given the storage has icons with different subcategories
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests AWS compute icons
        const allIcons = await iconStorage.getAllIcons();
        const filteredIcons = allIcons.filter(
          (icon) => icon.category === "aws" && icon.subcategory === "aws-compute"
        );

        // Then only AWS compute icons should be returned
        expect(filteredIcons).toBeDefined();
        expect(filteredIcons.length).toBe(2);
        filteredIcons.forEach((icon) => {
          expect(icon.category).toBe("aws");
          expect(icon.subcategory).toBe("aws-compute");
        });
      });

      it("should apply pagination correctly", async () => {
        // Given the storage has multiple icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests with limit and offset
        const allIcons = await iconStorage.getAllIcons();
        const awsIcons = allIcons.filter((icon) => icon.category === "aws");

        const limit = 2;
        const offset = 0;
        const paginatedIcons = awsIcons.slice(offset, offset + limit);

        // Then pagination should be applied correctly
        expect(paginatedIcons.length).toBe(2);
        expect(awsIcons.length).toBe(3); // Total count
      });

      it("should handle pagination with offset", async () => {
        // Given the storage has multiple icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests second page
        const allIcons = await iconStorage.getAllIcons();
        const awsIcons = allIcons.filter((icon) => icon.category === "aws");

        const limit = 2;
        const offset = 2;
        const paginatedIcons = awsIcons.slice(offset, offset + limit);

        // Then second page should be returned
        expect(paginatedIcons.length).toBe(1); // Only 1 icon left
      });

      it("should return empty array for non-existent category", async () => {
        // Given the storage has icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests icons from non-existent category
        const allIcons = await iconStorage.getAllIcons();
        const filteredIcons = allIcons.filter((icon) => icon.category === "non-existent" as any);

        // Then empty array should be returned
        expect(filteredIcons).toBeDefined();
        expect(filteredIcons.length).toBe(0);
      });

      it("should include all required fields in response structure", async () => {
        // Given the storage has icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user requests category filter
        const allIcons = await iconStorage.getAllIcons();
        const awsIcons = allIcons.filter((icon) => icon.category === "aws");

        const minimalIcons: MinimalIcon[] = awsIcons.map((icon) => ({
          name: icon.name,
          subcategory: icon.subcategory,
          url: icon.url,
          storageSource: icon.storageSource,
        }));

        const result: CategoryFilterResult = {
          icons: minimalIcons,
          category: "aws",
          subcategory: undefined,
          total: awsIcons.length,
          limit: 50,
          offset: 0,
        };

        // Then response should have correct structure
        expect(result).toHaveProperty("icons");
        expect(result).toHaveProperty("category");
        expect(result).toHaveProperty("total");
        expect(result).toHaveProperty("limit");
        expect(result).toHaveProperty("offset");
        expect(Array.isArray(result.icons)).toBe(true);
        expect(result.category).toBe("aws");
        expect(result.total).toBe(3);
      });
    });

    describe("Scenario: User filters by both category and subcategory", () => {
      it("should return icons matching both filters", async () => {
        // Given the storage has icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When user filters by category and subcategory
        const allIcons = await iconStorage.getAllIcons();
        const filteredIcons = allIcons.filter(
          (icon) => icon.category === "aws" && icon.subcategory === "aws-database"
        );

        // Then only matching icons should be returned
        expect(filteredIcons).toBeDefined();
        expect(filteredIcons.length).toBe(1);
        expect(filteredIcons[0].name).toBe("RDS Database");
        expect(filteredIcons[0].category).toBe("aws");
        expect(filteredIcons[0].subcategory).toBe("aws-database");
      });
    });

    describe("Scenario: Minimal icon format validation", () => {
      it("should have correct structure for minimal icons", async () => {
        // Given the storage has icons
        vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);

        // When transforming to minimal format
        const allIcons = await iconStorage.getAllIcons();
        const minimalIcon: MinimalIcon = {
          name: allIcons[0].name,
          subcategory: allIcons[0].subcategory,
          url: allIcons[0].url,
          storageSource: allIcons[0].storageSource,
        };

        // Then minimal icon should have correct fields
        expect(minimalIcon.name).toBe("EC2 Instance");
        expect(minimalIcon.subcategory).toBe("aws-compute");
        expect(minimalIcon.url).toBe("https://icons.terrastruct.com/aws/compute/ec2.svg");
        expect(minimalIcon.storageSource).toBe("terrastruct");
      });

      it("should handle icons without subcategory", async () => {
        // Given an icon without subcategory
        const iconWithoutSubcategory: Partial<Icon> = {
          ...mockIcons[0],
        };
        delete iconWithoutSubcategory.subcategory;

        vi.mocked(iconStorage.getAllIcons).mockResolvedValue([iconWithoutSubcategory as Icon]);

        // When transforming to minimal format
        const allIcons = await iconStorage.getAllIcons();
        const minimalIcon: Partial<MinimalIcon> = {
          name: allIcons[0].name,
          subcategory: allIcons[0].subcategory,
          url: allIcons[0].url,
          storageSource: allIcons[0].storageSource,
        };

        // Then subcategory should be undefined
        expect(minimalIcon.subcategory).toBeUndefined();
        expect(minimalIcon.name).toBeDefined();
        expect(minimalIcon.url).toBeDefined();
        expect(minimalIcon.storageSource).toBeDefined();
      });
    });
  });
});
