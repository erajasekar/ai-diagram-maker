import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { transformIconUrl, transformIconUrls } from "../../../lib/utils/url-transformer";
import type { Icon } from "../../../lib/types/icon";

describe("URL Transformer", () => {
  const originalEnv = process.env.NEXT_PUBLIC_APP_URL;

  beforeEach(() => {
    // Set test environment variable
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
  });

  afterEach(() => {
    // Restore original environment
    process.env.NEXT_PUBLIC_APP_URL = originalEnv;
  });

  describe("transformIconUrl", () => {
    it("should transform local icon with relative path to full URL", () => {
      const icon: Icon = {
        id: "local-test-icon",
        name: "Test Icon",
        keywords: ["test"],
        category: "dev",
        subcategory: "dev",
        storageSource: "local",
        url: "/icons/test.svg",
        attribution: "Local",
        license: "MIT",
        importedAt: "2024-01-01T00:00:00.000Z",
      };

      const transformed = transformIconUrl(icon);

      expect(transformed.url).toBe("https://example.com/icons/test.svg");
      expect(transformed.id).toBe(icon.id);
      expect(transformed.storageSource).toBe("local");
    });

    it("should not transform terrastruct icons", () => {
      const icon: Icon = {
        id: "terrastruct-aws-dynamodb",
        name: "AWS DynamoDB",
        keywords: ["database"],
        category: "aws",
        subcategory: "database",
        storageSource: "terrastruct",
        url: "https://icons.terrastruct.com/aws%2Fdynamodb.svg",
        attribution: "Terrastruct",
        license: "MIT",
        importedAt: "2024-01-01T00:00:00.000Z",
      };

      const transformed = transformIconUrl(icon);

      expect(transformed.url).toBe("https://icons.terrastruct.com/aws%2Fdynamodb.svg");
    });

    it("should not transform local icons with absolute URLs", () => {
      const icon: Icon = {
        id: "local-test-icon",
        name: "Test Icon",
        keywords: ["test"],
        category: "dev",
        subcategory: "dev",
        storageSource: "local",
        url: "https://cdn.example.com/icons/test.svg",
        attribution: "Local",
        license: "MIT",
        importedAt: "2024-01-01T00:00:00.000Z",
      };

      const transformed = transformIconUrl(icon);

      expect(transformed.url).toBe("https://cdn.example.com/icons/test.svg");
    });

    it("should handle URL with trailing slash in domain", () => {
      process.env.NEXT_PUBLIC_APP_URL = "https://example.com/";

      const icon: Icon = {
        id: "local-test-icon",
        name: "Test Icon",
        keywords: ["test"],
        category: "dev",
        subcategory: "dev",
        storageSource: "local",
        url: "/icons/test.svg",
        attribution: "Local",
        license: "MIT",
        importedAt: "2024-01-01T00:00:00.000Z",
      };

      const transformed = transformIconUrl(icon);

      expect(transformed.url).toBe("https://example.com/icons/test.svg");
    });

    it("should use localhost fallback when NEXT_PUBLIC_APP_URL is not set", () => {
      delete process.env.NEXT_PUBLIC_APP_URL;

      const icon: Icon = {
        id: "local-test-icon",
        name: "Test Icon",
        keywords: ["test"],
        category: "dev",
        subcategory: "dev",
        storageSource: "local",
        url: "/icons/test.svg",
        attribution: "Local",
        license: "MIT",
        importedAt: "2024-01-01T00:00:00.000Z",
      };

      const transformed = transformIconUrl(icon);

      expect(transformed.url).toMatch(/^http:\/\/localhost:\d+\/icons\/test\.svg$/);
    });
  });

  describe("transformIconUrls", () => {
    it("should transform multiple icons correctly", () => {
      const icons: Icon[] = [
        {
          id: "local-icon-1",
          name: "Local Icon 1",
          keywords: ["test"],
          category: "dev",
          subcategory: "dev",
          storageSource: "local",
          url: "/icons/local1.svg",
          attribution: "Local",
          license: "MIT",
          importedAt: "2024-01-01T00:00:00.000Z",
        },
        {
          id: "terrastruct-icon",
          name: "Terrastruct Icon",
          keywords: ["test"],
          category: "aws",
          subcategory: "aws",
          storageSource: "terrastruct",
          url: "https://icons.terrastruct.com/aws%2Ftest.svg",
          attribution: "Terrastruct",
          license: "MIT",
          importedAt: "2024-01-01T00:00:00.000Z",
        },
        {
          id: "local-icon-2",
          name: "Local Icon 2",
          keywords: ["test"],
          category: "dev",
          subcategory: "dev",
          storageSource: "local",
          url: "/icons/local2.svg",
          attribution: "Local",
          license: "MIT",
          importedAt: "2024-01-01T00:00:00.000Z",
        },
      ];

      const transformed = transformIconUrls(icons);

      expect(transformed).toHaveLength(3);
      expect(transformed[0].url).toBe("https://example.com/icons/local1.svg");
      expect(transformed[1].url).toBe("https://icons.terrastruct.com/aws%2Ftest.svg");
      expect(transformed[2].url).toBe("https://example.com/icons/local2.svg");
    });

    it("should return empty array for empty input", () => {
      const transformed = transformIconUrls([]);
      expect(transformed).toEqual([]);
    });
  });
});
