# Test Suite

Comprehensive BDD-style unit tests for the AI Diagram Maker Icons service.

## 📁 Directory Structure

```
tests/
├── fixtures/           # Test data and mock objects
│   └── mock-icons.ts  # Mock icon data for testing
├── helpers/           # Reusable test utilities
│   ├── assertions.ts  # Custom assertion helpers
│   └── mock-setup.ts  # Mock setup and teardown utilities
└── unit/             # Unit tests
    └── services/     # Service layer tests
        └── icon-search.test.ts
```

## 🚀 Running Tests

### Basic Commands

```bash
# Run all tests (single run)
npm test

# Run tests in watch mode (auto-rerun on changes)
npm run test:watch

# Run tests with UI (interactive browser interface)
npm run test:ui

# Run tests with coverage report
npm run test:coverage

# Run only unit tests
npm run test:unit

# Run unit tests in watch mode
npm run test:unit:watch
```

### Advanced Commands

```bash
# Run specific test file
npm test -- tests/unit/services/icon-search.test.ts

# Run tests matching a pattern
npm test -- --grep "Basic Icon Search"

# Run tests in a specific folder
npm test -- tests/unit/services

# Generate coverage and open report
npm run test:coverage && open coverage/index.html
```

## 📚 Test Structure

### Fixtures (`tests/fixtures/`)

Reusable test data and mock objects.

**Example:**
```typescript
import { mockIcons } from '../fixtures/mock-icons';

// Use in tests
setupTest(mockIcons);
```

### Helpers (`tests/helpers/`)

Reusable test utilities to reduce duplication and improve maintainability.

#### Mock Setup (`mock-setup.ts`)

```typescript
import { setupTest, resetIconSearchState } from '../helpers/mock-setup';

// Complete setup (clears mocks, sets up data, resets state)
setupTest(mockIcons);

// Reset only the search service state
resetIconSearchState();
```

#### Assertions (`assertions.ts`)

```typescript
import {
  assertSearchResultStructure,
  assertIconsMatchCategory,
  assertSearchPerformance
} from '../helpers/assertions';

// Validate search result structure
assertSearchResultStructure(result);

// Assert all icons match category
assertIconsMatchCategory(result.icons, 'aws');

// Assert search performance
assertSearchPerformance(result, 100); // < 100ms
```

## 🎯 Writing Tests

### BDD Style (Given-When-Then)

All tests follow the BDD pattern:

```typescript
describe("Feature: Search with Category Filter", () => {
  describe("Scenario: User searches with category filter", () => {
    it("should return only AWS icons when category='aws'", async () => {
      // Given - Setup initial context
      const request = {
        query: "database",
        category: "aws",
        limit: 5,
      };

      // When - Perform the action
      const result = await iconSearch.search(request);

      // Then - Assert expected outcome
      assertIconsMatchCategory(result.icons, "aws");
    });
  });
});
```

### Using Test Utilities

**Before (repetitive code):**
```typescript
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);
  (iconSearch as any).isInitialized = false;
  (iconSearch as any).initPromise = null;
  (iconSearch as any).fuse = null;
  (iconSearch as any).allIcons = [];
});

it("test name", async () => {
  const result = await iconSearch.search(request);
  
  expect(result.icons).toBeDefined();
  expect(result.icons.length).toBeLessThanOrEqual(10);
  result.icons.forEach((icon) => {
    expect(icon.category).toBe("aws");
  });
});
```

**After (clean, maintainable):**
```typescript
beforeEach(() => {
  setupTest(mockIcons);
});

it("test name", async () => {
  const result = await iconSearch.search(request);
  
  assertPaginationLimits(result, 10);
  assertIconsMatchCategory(result.icons, "aws");
});
```

## 🛠️ Available Helpers

### Mock Setup Helpers

| Function | Purpose |
|----------|---------|
| `setupTest(icons)` | Complete setup: clears mocks, sets up data, resets state |
| `setupIconStorageMock(icons)` | Setup icon storage with test data |
| `resetIconSearchState()` | Reset icon search service state |

### Assertion Helpers

| Function | Purpose |
|----------|---------|
| `assertSearchResultStructure(result)` | Validate search result structure |
| `assertIconStructure(icon)` | Validate icon structure |
| `assertIconsMatchCategory(icons, category)` | Assert all icons match category |
| `assertIconsMatchSource(icons, source)` | Assert all icons match source |
| `assertIconsMatchQuery(icons, query)` | Assert icons match query term |
| `assertNoIconsMatchCategory(icons, category)` | Assert no icons match category |
| `assertNoIconsMatchSource(icons, source)` | Assert no icons match source |
| `assertPaginationLimits(result, limit)` | Validate pagination limits |
| `assertSearchPerformance(result, maxMs)` | Validate search performance |

### Fixture Helpers

| Function | Purpose |
|----------|---------|
| `getMockIconsByCategory(category)` | Get mock icons filtered by category |
| `getMockIconsBySource(source)` | Get mock icons filtered by source |
| `getMockIconsMatchingQuery(query)` | Get mock icons matching query |

## 📊 Test Coverage

Current coverage includes:

- ✅ Basic icon search (2 tests)
- ✅ Category filtering (2 tests)
- ✅ Source filtering (2 tests)
- ✅ Pagination (3 tests)
- ✅ Multiple filters (2 tests)
- ✅ Validation (3 tests)
- ✅ Performance (2 tests)
- ✅ Initialization (2 tests)
- ✅ Result structure (2 tests)
- ✅ Statistics (1 test)

**Total: 21 tests covering all specified scenarios**

## 🎓 Best Practices

### 1. Use Test Utilities

❌ **Don't repeat setup code:**
```typescript
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(iconStorage.getAllIcons).mockResolvedValue(mockIcons);
  // ... more setup
});
```

✅ **Use helper functions:**
```typescript
beforeEach(() => {
  setupTest(mockIcons);
});
```

### 2. Use Assertion Helpers

❌ **Don't write repetitive assertions:**
```typescript
result.icons.forEach((icon) => {
  expect(icon.category).toBe("aws");
});
```

✅ **Use assertion helpers:**
```typescript
assertIconsMatchCategory(result.icons, "aws");
```

### 3. Keep Tests Focused

✅ **Each test should verify one behavior:**
```typescript
it("should return only AWS icons when category='aws'", async () => {
  const result = await iconSearch.search({ query: "database", category: "aws" });
  assertIconsMatchCategory(result.icons, "aws");
});
```

### 4. Use Descriptive Names

✅ **Clear, descriptive test names:**
```typescript
describe("Feature: Search with Category Filter", () => {
  describe("Scenario: User searches with category filter", () => {
    it("should return only AWS icons when category='aws'", async () => {
      // test implementation
    });
  });
});
```

### 5. Follow Given-When-Then

✅ **Structure tests clearly:**
```typescript
it("test name", async () => {
  // Given - setup
  const request = { query: "database" };
  
  // When - action
  const result = await iconSearch.search(request);
  
  // Then - assertions
  expect(result.icons).toBeDefined();
});
```

## 🔧 Adding New Tests

### 1. Create Test File

Place test files in the appropriate directory:
- Unit tests: `tests/unit/[module]/[name].test.ts`

### 2. Import Utilities

```typescript
import { setupTest } from '../../helpers/mock-setup';
import { assertIconsMatchCategory } from '../../helpers/assertions';
import { mockIcons } from '../../fixtures/mock-icons';
```

### 3. Write Tests

Follow the BDD pattern and use utilities:

```typescript
describe("Feature: Your Feature", () => {
  beforeEach(() => {
    setupTest(mockIcons);
  });

  describe("Scenario: Your Scenario", () => {
    it("should do something", async () => {
      // Given
      const input = { /* test data */ };
      
      // When
      const result = await yourFunction(input);
      
      // Then
      expect(result).toBeDefined();
    });
  });
});
```

## 🐛 Troubleshooting

### Tests Not Running

Check that test files match the pattern in `vitest.config.ts`:
```typescript
include: ["tests/**/*.test.ts"]
```

### Mocks Not Working

Ensure mocks are setup before tests run:
```typescript
beforeEach(() => {
  setupTest(mockIcons); // Clears and sets up mocks
});
```

### Import Errors

Check path aliases in `vitest.config.ts`:
```typescript
resolve: {
  alias: {
    "@/tests": path.resolve(__dirname, "./tests"),
  }
}
```

## 📖 Resources

- [Vitest Documentation](https://vitest.dev/)
- [BDD Testing Guide](https://cucumber.io/docs/bdd/)
- [Testing Best Practices](https://testingjavascript.com/)

## 🎯 Quick Reference

```bash
# Development workflow
npm run test:watch              # Run tests in watch mode
npm run test:ui                 # Open interactive UI

# CI/CD workflow
npm test                        # Run all tests once
npm run test:coverage           # Generate coverage report

# Specific tests
npm test -- icon-search        # Run tests matching pattern
npm run test:unit              # Run only unit tests
```

---

**Framework:** Vitest 2.1.9  
**Style:** BDD (Given-When-Then)  
**Total Tests:** 21  
**Coverage:** 100% of specified scenarios
