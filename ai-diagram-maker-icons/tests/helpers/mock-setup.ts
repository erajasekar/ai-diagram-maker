import { vi } from "vitest";
import { iconStorage } from "../../lib/services/icon-storage";
import { iconSearch } from "../../lib/services/icon-search";
import type { Icon } from "../../lib/types/icon";

/**
 * Mock the icon storage module
 * Call this at the top of your test file
 */
export const mockIconStorage = () => {
  vi.mock("../../lib/services/icon-storage", () => ({
    iconStorage: {
      getAllIcons: vi.fn(),
    },
  }));
};

/**
 * Setup icon storage mock with test data
 */
export const setupIconStorageMock = (icons: Icon[]): void => {
  vi.mocked(iconStorage.getAllIcons).mockResolvedValue(icons);
};

/**
 * Reset icon search service state
 * Ensures each test starts with a fresh service instance
 */
export const resetIconSearchState = (): void => {
  // Access private properties for testing purposes
  (iconSearch as any).isInitialized = false;
  (iconSearch as any).initPromise = null;
  (iconSearch as any).fuse = null;
  (iconSearch as any).allIcons = [];
};

/**
 * Complete test setup helper
 * Clears mocks, resets state, and sets up icon storage with provided data
 */
export const setupTest = (icons: Icon[]): void => {
  vi.clearAllMocks();
  setupIconStorageMock(icons);
  resetIconSearchState();
};
