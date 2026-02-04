import { describe, it, expect, beforeEach, vi } from "vitest";
import { iconSearch } from "../../../lib/services/icon-search";
import { iconStorage } from "../../../lib/services/icon-storage";
import type { SearchRequest } from "../../../lib/types/api";

// Test fixtures
import { mockIcons } from "../../fixtures/mock-icons";

// Test helpers
import {
  assertSearchResultStructure,
  assertIconStructure,
  assertPaginationLimits,
  assertSearchPerformance,
} from "../../helpers/assertions";

// Mock icon storage module
vi.mock("../../../lib/services/icon-storage", () => ({
  iconStorage: {
    getAllIcons: vi.fn(),
  },
}));

describe("Icon Search Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);
    (iconSearch as any).isInitialized = false;
    (iconSearch as any).initPromise = null;
    (iconSearch as any).fuse = null;
    (iconSearch as any).allIcons = [];
  });

  describe("Feature: Basic Icon Search", () => {
    describe("Scenario: User searches with a basic query", () => {
      it("should return icons matching the query 'database' with limit 10", async () => {
        // Given a search request with query "database" and limit 10
        const request: SearchRequest = {
          query: "database",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should contain matching icons
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeGreaterThan(0);
        assertPaginationLimits(result, 10);
        expect(result.total).toBeGreaterThan(0);
        expect(result.query).toBe("database");
        expect(result.took).toBeGreaterThan(0);

        // And icons should contain "database" in name or keywords
        result.icons.forEach((icon) => {
          const hasMatch =
            icon.name.toLowerCase().includes("database") ||
            icon.keywords.some((k) => k.toLowerCase().includes("database")) ||
            icon.subcategory?.toLowerCase().includes("database");
          expect(hasMatch).toBe(true);
        });
      });

      it("should return icons matching the query 'aws-database' with limit 10", async () => {
        // Given a search request with hyphenated query
        const request: SearchRequest = {
          query: "aws-database",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should contain AWS database icons
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeGreaterThan(0);
        expect(result.total).toBeGreaterThan(0);
        expect(result.query).toBe("aws-database");

        // And icons should be related to AWS and database
        const hasAwsDatabase = result.icons.some(
          (icon) =>
            icon.category === "aws" &&
            (icon.name.toLowerCase().includes("database") ||
              icon.keywords.some((k) => k.toLowerCase().includes("database")))
        );
        expect(hasAwsDatabase).toBe(true);
      });

      it("should return icons matching only subcategory when query 'companies' is not in name", async () => {
        // Given a search request with query "companies" that only matches subcategory
        const request: SearchRequest = {
          query: "companies",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should contain icons with "companies" subcategory
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeGreaterThan(0);
        expect(result.total).toBeGreaterThan(0);
        expect(result.query).toBe("companies");

        // And all icons should have "companies" in subcategory
        result.icons.forEach((icon) => {
          const hasMatch =
            icon.subcategory?.toLowerCase().includes("companies") ||
            icon.name.toLowerCase().includes("companies") ||
            icon.keywords.some((k) => k.toLowerCase().includes("companies"));
          expect(hasMatch).toBe(true);
        });

        // And specifically should match the subcategory field
        const hasSubcategoryMatch = result.icons.some(
          (icon) => icon.subcategory?.toLowerCase() === "companies"
        );
        expect(hasSubcategoryMatch).toBe(true);
      });
    });
  });

  describe("Feature: Search with Category Filter", () => {
    describe("Scenario: User searches with category filter", () => {
      it("should return only AWS icons when category filter is 'aws'", async () => {
        // Given a search request filtered by AWS category
        const request: SearchRequest = {
          query: "database",
          category: "aws",
          limit: 5,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then all returned icons should be from AWS category
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeGreaterThan(0);
        assertPaginationLimits(result, 5);
        
        result.icons.forEach((icon) => {
          expect(icon.category).toBe("aws");
        });
        
        result.icons.forEach((icon) => {
          const hasMatch =
            icon.name.toLowerCase().includes("database") ||
            icon.keywords.some((k) => k.toLowerCase().includes("database")) ||
            icon.subcategory?.toLowerCase().includes("database");
          expect(hasMatch).toBe(true);
        });
      });

      it("should not return icons from other categories when filtered", async () => {
        // Given a search request filtered by AWS category
        const request: SearchRequest = {
          query: "database",
          category: "aws",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then no Azure or GCP icons should be returned
        const hasNonAwsIcon = result.icons.some(
          (icon) => icon.category !== "aws"
        );
        expect(hasNonAwsIcon).toBe(false);
      });
    });
  });

  describe("Feature: Search with Source Filter", () => {
    describe("Scenario: User searches with source filter", () => {
      it("should return only Terrastruct icons when source filter is 'terrastruct'", async () => {
        // Given a search request filtered by Terrastruct source
        const request: SearchRequest = {
          query: "github",
          source: "terrastruct",
          limit: 5,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then all returned icons should be from Terrastruct
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeGreaterThan(0);
        
        result.icons.forEach((icon) => {
          expect(icon.storageSource).toBe("terrastruct");
        });
      });

      it("should not return custom icons when source is filtered to terrastruct", async () => {
        // Given a search request filtered by Terrastruct source
        const request: SearchRequest = {
          query: "github",
          source: "terrastruct",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then no custom source icons should be returned
        const hasCustomIcon = result.icons.some(
          (icon) => icon.storageSource === "custom"
        );
        expect(hasCustomIcon).toBe(false);
      });
    });
  });

  describe("Feature: Search with Pagination", () => {
    describe("Scenario: User searches with pagination parameters", () => {
      it("should return correct results with offset 0 and limit 5", async () => {
        // Given a search request with pagination
        const request: SearchRequest = {
          query: "database",
          limit: 5,
          offset: 0,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should respect the limit
        expect(result.icons).toBeDefined();
        assertPaginationLimits(result, 5);
        expect(result.total).toBeGreaterThan(0);
      });

      it("should return different results when offset changes", async () => {
        // Given two search requests with different offsets
        const firstPage: SearchRequest = {
          query: "database",
          limit: 2,
          offset: 0,
        };

        const secondPage: SearchRequest = {
          query: "database",
          limit: 2,
          offset: 2,
        };

        // When both searches are performed
        const firstResult = await iconSearch.search(firstPage);
        const secondResult = await iconSearch.search(secondPage);

        // Then the results should be different (if enough results exist)
        if (firstResult.total > 2) {
          expect(firstResult.icons[0].id).not.toBe(secondResult.icons[0]?.id);
        }

        // And both should have the same total count
        expect(firstResult.total).toBe(secondResult.total);
      });

      it("should handle offset beyond available results gracefully", async () => {
        // Given a search request with a large offset
        const request: SearchRequest = {
          query: "database",
          limit: 5,
          offset: 1000,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should have empty icons array
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBe(0);
        expect(result.total).toBeGreaterThan(0);
      });
    });
  });

  describe("Feature: Search with Multiple Filters", () => {
    describe("Scenario: User searches with all filter combinations", () => {
      it("should return AWS Lambda icons from Terrastruct with all filters applied", async () => {
        // Given a search request with all filters
        const request: SearchRequest = {
          query: "lambda",
          category: "aws",
          source: "terrastruct",
          limit: 10,
          offset: 0,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then all filters should be applied
        expect(result.icons).toBeDefined();
        expect(result.query).toBe("lambda");

        result.icons.forEach((icon) => {
          expect(icon.category).toBe("aws");
          expect(icon.storageSource).toBe("terrastruct");

          const hasMatch =
            icon.name.toLowerCase().includes("lambda") ||
            icon.keywords.some((k) => k.toLowerCase().includes("lambda"));
          expect(hasMatch).toBe(true);
        });
      });

      it("should return empty results when filters don't match any icons", async () => {
        // Given a search request that shouldn't match anything
        const request: SearchRequest = {
          query: "nonexistent-icon-xyz-123",
          category: "aws",
          source: "terrastruct",
          limit: 10,
          offset: 0,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should be empty
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBe(0);
        expect(result.total).toBe(0);
      });
    });
  });

  describe("Feature: Search Validation", () => {
    describe("Scenario: User provides empty query", () => {
      it("should handle empty query string", async () => {
        // Given a search request with empty query
        const request: SearchRequest = {
          query: "",
          limit: 5,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then it should return results (Fuse.js handles empty queries)
        expect(result.icons).toBeDefined();
        expect(result.query).toBe("");
        expect(result.total).toBeDefined();
      });
    });

    describe("Scenario: User searches for non-existent content", () => {
      it("should return zero results when query has no matches", async () => {
        // Given a search request with a query that doesn't match anything
        const request: SearchRequest = {
          query: "xyznonexistentquery12345",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should be empty
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBe(0);
        expect(result.total).toBe(0);
        expect(result.query).toBe("xyznonexistentquery12345");
        expect(result.took).toBeGreaterThan(0);
      });

      it("should return zero results when category filter excludes all matches", async () => {
        // Given a search request where category filter eliminates all results
        const request: SearchRequest = {
          query: "slack",
          category: "aws", // Slack is not in AWS category
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should be empty
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBe(0);
        expect(result.total).toBe(0);
      });

      it("should return zero results when combining filters that don't match", async () => {
        // Given a search request with incompatible filters
        const request: SearchRequest = {
          query: "database",
          category: "social", // No database in social category
          source: "terrastruct",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should be empty
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBe(0);
        expect(result.total).toBe(0);
      });
    });

    describe("Scenario: User provides invalid limit", () => {
      it("should handle limit exceeding maximum", async () => {
        // Given a search request with limit of 200 (exceeds max of 100)
        const request: SearchRequest = {
          query: "database",
          limit: 200,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then it should still return results (service doesn't validate, API layer does)
        expect(result.icons).toBeDefined();
        expect(result.icons.length).toBeLessThanOrEqual(200);
      });

      it("should handle limit of 1", async () => {
        // Given a search request with minimum limit
        const request: SearchRequest = {
          query: "database",
          limit: 1,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then it should return at most 1 result
        expect(result.icons).toBeDefined();
        assertPaginationLimits(result, 1);
      });
    });
  });

  describe("Feature: Search Performance", () => {
    describe("Scenario: Search should be fast", () => {
      it("should complete search in reasonable time", async () => {
        // Given a search request
        const request: SearchRequest = {
          query: "database",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then it should complete quickly (< 100ms for in-memory search)
        assertSearchPerformance(result, 100);
      });

      it("should track search execution time", async () => {
        // Given a search request
        const request: SearchRequest = {
          query: "database",
          limit: 5,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the took field should be present and valid
        expect(result.took).toBeDefined();
        expect(result.took).toBeGreaterThanOrEqual(0);
        expect(typeof result.took).toBe("number");
      });
    });
  });

  describe("Feature: Search Initialization", () => {
    describe("Scenario: Search service initialization", () => {
      it("should initialize only once on first search", async () => {
        // Given multiple search requests
        const request: SearchRequest = {
          query: "database",
          limit: 5,
        };

        // When multiple searches are performed
        await iconSearch.search(request);
        await iconSearch.search(request);
        await iconSearch.search(request);

        // Then getAllIcons should be called only once
        expect(iconStorage.getAllIcons).toHaveBeenCalledTimes(1);
      });

      it("should throw error if search index fails to initialize", async () => {
        // Given iconStorage that throws an error
        vi.mocked(iconStorage.getAllIcons).mockRejectedValueOnce(
          new Error("Storage failed")
        );

        // Reset initialization state
        (iconSearch as any).isInitialized = false;
        (iconSearch as any).initPromise = null;

        // When search is attempted
        const request: SearchRequest = {
          query: "database",
          limit: 5,
        };

        // Then it should throw an error
        await expect(iconSearch.search(request)).rejects.toThrow();
      });
    });
  });

  describe("Feature: Search Result Structure", () => {
    describe("Scenario: Verify search result format", () => {
      it("should return result with correct structure", async () => {
        // Given a search request
        const request: SearchRequest = {
          query: "database",
          limit: 10,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then the result should have correct structure
        assertSearchResultStructure(result);
      });

      it("should return icons with complete icon structure", async () => {
        // Given a search request
        const request: SearchRequest = {
          query: "database",
          limit: 1,
        };

        // When the search is performed
        const result = await iconSearch.search(request);

        // Then each icon should have required fields
        if (result.icons.length > 0) {
          assertIconStructure(result.icons[0]);
        }
      });
    });
  });

  describe("Feature: Search Statistics", () => {
    describe("Scenario: Get search service statistics", () => {
      it("should return search statistics", async () => {
        // Given the search service is initialized
        await iconSearch.initialize();

        // When statistics are requested
        const stats = await iconSearch.getStats();

        // Then it should return valid statistics
        expect(stats).toBeDefined();
        expect(stats).toHaveProperty("totalIcons");
        expect(stats).toHaveProperty("fuseIndexSize");
        expect(stats!.totalIcons).toBe(mockIcons.length);
      });
    });
  });
});
