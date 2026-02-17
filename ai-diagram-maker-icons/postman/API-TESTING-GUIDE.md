# Icon Edit Feature - API Testing Guide with Postman

## 📋 Overview

This guide explains how to test the APIs needed for the **Icon Edit Feature** using Postman. All three required APIs are already implemented and ready to use.

## ✅ APIs Available

| API | Endpoint | Method | Description |
|-----|----------|--------|-------------|
| **1. Get Categories** | `/api/v1/categories` | GET | List all icon categories with counts |
| **2. Get Icons by Category** | `/api/v1/icons/category/{category}` | GET | Get all icons in a specific category |
| **3. Search Icons** | `/api/v1/icons/search` | POST | Search icons by keyword |

---

## 🚀 Quick Start

### Prerequisites
1. **Postman** installed ([Download here](https://www.postman.com/downloads/))
2. **API server running** locally on port 3000
3. **API key** from `.env.local` file

### Step 1: Start the API Server

```powershell
cd d:\ai-diagram-maker\ai-diagram-maker-icons
npm run dev
```

Wait for the server to start on `http://localhost:3000`

### Step 2: Import Postman Collection

1. Open Postman
2. Click **Import** button (top left)
3. Navigate to: `d:\ai-diagram-maker\ai-diagram-maker-icons\postman\`
4. Import **both files**:
   - ✅ `postman-collection-v1.json` (the API collection)
   - ✅ `postman-environment.json` (the environment variables)

### Step 3: Select Environment

1. In Postman, look at the top-right corner
2. Click the **environment dropdown**
3. Select: **"Icon Search Tool - Local (Icon Edit Feature)"**
4. Verify the variables:
   - `BASE_URL`: `http://localhost:3000`
   - `API_KEY`: `e2346949d99f49ca39f3388283932c63d2421d8697e86404a5312c6bbe2ca33a`

---

## 🧪 Testing Each API

### API 1: Get All Categories

**Purpose**: Load category tabs for the icon picker modal (AWS, Azure, Essentials, etc.)

**Endpoint**: `GET /api/v1/categories`

**How to Test**:
1. In Postman, navigate to: `1. Categories (Icon Edit Feature)` → `List All Categories`
2. Click **Send**

**Expected Response** (200 OK):
```json
{
  "categories": [
    {
      "id": "aws",
      "name": "AWS",
      "iconCount": 423
    },
    {
      "id": "azure",
      "name": "Azure",
      "iconCount": 312
    },
    {
      "id": "essentials",
      "name": "Essentials",
      "iconCount": 156
    },
    {
      "id": "dev",
      "name": "Dev",
      "iconCount": 245
    },
    {
      "id": "gcp",
      "name": "GCP",
      "iconCount": 187
    }
    // ... more categories
  ],
  "total": 12
}
```

**What to Check**:
- ✅ Status code is `200`
- ✅ Response has `categories` array
- ✅ Each category has `id`, `name`, and `iconCount`
- ✅ Total count matches array length

**UI Usage**: This response populates the category tabs/chips in the icon picker modal.

---

### API 2: Get Icons by Category

**Purpose**: Load icons when user selects a category

**Endpoint**: `GET /api/v1/icons/category/{category}?limit=50&offset=0`

**How to Test**:

#### Test 2.1: Get AWS Icons
1. Navigate to: `2. Icons by Category` → `Get AWS Icons`
2. Click **Send**

**Expected Response** (200 OK):
```json
{
  "icons": [
    {
      "id": "terrastruct-aws-s3-abc123",
      "name": "Amazon S3",
      "url": "https://icons.terrastruct.com/aws/Storage/Amazon-S3.svg",
      "category": "aws",
      "subcategory": "aws-storage",
      "keywords": ["s3", "storage", "bucket", "aws"]
    },
    {
      "id": "terrastruct-aws-ec2-def456",
      "name": "Amazon EC2",
      "url": "https://icons.terrastruct.com/aws/Compute/Amazon-EC2.svg",
      "category": "aws",
      "subcategory": "aws-compute",
      "keywords": ["ec2", "compute", "instance", "aws"]
    }
    // ... up to 50 icons
  ],
  "category": "aws",
  "total": 423,
  "limit": 50,
  "offset": 0
}
```

**What to Check**:
- ✅ Status code is `200`
- ✅ Response has `icons` array (up to 50 items)
- ✅ `category` field matches request ("aws")
- ✅ Each icon has: `id`, `name`, `url`, `category`, `keywords`
- ✅ `total` shows total count of icons in this category

#### Test 2.2: Get Azure Icons
1. Navigate to: `2. Icons by Category` → `Get Azure Icons`
2. Click **Send**
3. Verify response has Azure icons

#### Test 2.3: Get Essentials Icons
1. Navigate to: `2. Icons by Category` → `Get Essentials Icons`
2. Click **Send**
3. Verify response has Essentials icons

#### Test 2.4: Test Pagination
1. Navigate to: `2. Icons by Category` → `Get Icons - With Pagination (Page 2)`
2. Click **Send**
3. Verify:
   - `offset: 20` (skips first 20 icons)
   - `limit: 20` (returns next 20 icons)
   - Different icons than page 1

#### Test 2.5: Test Invalid Category
1. Navigate to: `2. Icons by Category` → `Get Icons - Invalid Category (Should Fail)`
2. Click **Send**
3. Verify:
   - Status code is `400 Bad Request`
   - Error message: `"Invalid category: invalid-category"`

**UI Usage**: This response fills the icon grid when user clicks a category tab.

**Valid Categories**:
- `arrows`
- `aws`
- `azure`
- `dev`
- `emotions`
- `essentials`
- `gcp`
- `icons`
- `images`
- `infra`
- `social`
- `tech`

---

### API 3: Search Icons

**Purpose**: Filter icons when user types in the search box

**Endpoint**: `POST /api/v1/icons/search`

**How to Test**:

#### Test 3.1: Basic Search
1. Navigate to: `3. Search Icons` → `Search - Basic Query`
2. Click **Send**

**Request Body**:
```json
{
  "query": "database",
  "limit": 10
}
```

**Expected Response** (200 OK):
```json
{
  "icons": [
    {
      "id": "terrastruct-postgresql-c26c23",
      "name": "PostgreSQL Database",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "category": "dev",
      "subcategory": "dev",
      "keywords": ["database", "db", "postgres", "postgresql", "sql"],
      "source": "terrastruct"
    },
    {
      "id": "terrastruct-mysql-9edb3c",
      "name": "MySQL Database",
      "url": "https://icons.terrastruct.com/dev/mysql.svg",
      "category": "dev",
      "subcategory": "dev",
      "keywords": ["database", "db", "mysql", "sql"],
      "source": "terrastruct"
    }
    // ... up to 10 icons
  ],
  "total": 42,
  "query": "database",
  "took": 3.2
}
```

**What to Check**:
- ✅ Status code is `200`
- ✅ Response has `icons` array
- ✅ `query` field matches request
- ✅ `total` shows total matching icons (not limited by `limit` param)
- ✅ `took` shows response time in milliseconds
- ✅ Icons are relevant to the search query

#### Test 3.2: Search for "server"
1. Navigate to: `3. Search Icons` → `Search - Server Icons`
2. Click **Send**
3. Verify icons are server-related

#### Test 3.3: Search for "cloud"
1. Navigate to: `3. Search Icons` → `Search - Cloud Icons`
2. Click **Send**
3. Verify icons are cloud-related

#### Test 3.4: Search with Category Filter
1. Navigate to: `3. Search Icons` → `Search - With Category Filter`
2. Click **Send**

**Request Body**:
```json
{
  "query": "database",
  "category": "dev",
  "limit": 10
}
```

Verify: Only shows database icons from the "dev" category

#### Test 3.5: Search with Pagination
1. Navigate to: `3. Search Icons` → `Search - With Pagination`
2. Modify `offset` to `10` to get page 2
3. Click **Send**
4. Verify different icons are returned

#### Test 3.6: Test Empty Query (Should Fail)
1. Navigate to: `3. Search Icons` → `Search - Empty Query (Should Fail)`
2. Click **Send**
3. Verify:
   - Status code is `400 Bad Request`
   - Error indicates validation failure

#### Test 3.7: Test Invalid Limit (Should Fail)
1. Navigate to: `3. Search Icons` → `Search - Invalid Limit (Should Fail)`
2. Click **Send**
3. Verify:
   - Status code is `400 Bad Request`
   - Error indicates limit exceeds maximum (100)

**UI Usage**: This response updates the icon grid in real-time as the user types.

**Search Behavior**:
- Searches across: `name`, `keywords`, `subcategory`
- Fuzzy matching enabled
- Case-insensitive
- Results sorted by relevance

**Request Parameters**:
| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `query` | string | ✅ Yes | - | - | Search keyword |
| `limit` | number | ❌ No | 20 | 100 | Results per page |
| `offset` | number | ❌ No | 0 | - | Skip N results |
| `category` | string | ❌ No | - | - | Filter by category |
| `source` | string | ❌ No | - | - | Filter by source (terrastruct/local) |

---

## 🔄 Complete Workflow Test

Test the complete Icon Edit Feature user flow:

1. Navigate to: `5. Icon Edit Feature Workflow`
2. Run each request in order:

### Step 1: Health Check
- Verify API is running
- No auth required
- Should return `{ "status": "ok" }`

### Step 2: List All Categories
- Load category tabs
- Returns all categories (aws, azure, dev, etc.)

### Step 3: Get AWS Icons (First Category)
- Modal opens → loads first category (AWS)
- Returns 50 AWS icons

### Step 4: Search for 'database'
- User types "database" in search box
- Returns all database-related icons across all categories

### Step 5: Switch to Dev Category
- User clicks "Dev" category tab
- Returns 50 Dev category icons

### Step 6: Load More Icons (Pagination)
- User scrolls down → infinite scroll
- Loads next 50 Dev icons (offset=50)

**This simulates the complete user journey of the Icon Edit Feature!**

---

## 🔒 Authentication Tests

All v1 APIs require the `x-api-key` header.

### Test Authentication Failure

1. Navigate to any request ending with `- No Auth (Should Fail)`
2. Click **Send**
3. Verify:
   - Status code is `401 Unauthorized`
   - Error message: `"Invalid or missing API key"`

**Example**:
- `1. Categories` → `List Categories - No Auth (Should Fail)`
- `2. Icons by Category` → `Get Icons - No Auth (Should Fail)`
- `3. Search Icons` → `Search - No Auth (Should Fail)`

---

## 📊 Automated Tests

The Postman collection includes automated tests for key endpoints.

### View Test Results

1. Click **Send** on any request
2. Click the **Test Results** tab (below the response)
3. See pass/fail status for each test

### Example Tests:
- ✅ Status code is 200
- ✅ Response has required fields
- ✅ Response structure is valid
- ✅ Error handling works correctly

### Run All Tests Automatically

1. Click the **Runner** button (top left in Postman)
2. Select: **"Icon Search Tool API - v1"** collection
3. Select: **"Icon Search Tool - Local"** environment
4. Click **Run Icon Search Tool API - v1**
5. Watch all tests execute automatically
6. View summary report

---

## ⚡ Performance Expectations

| API | Expected Response Time | Cache |
|-----|----------------------|-------|
| GET /api/v1/categories | < 100ms | ✅ Yes (1 hour) |
| GET /api/v1/icons/category/{category} | < 200ms | ✅ Yes (1 hour) |
| POST /api/v1/icons/search | < 500ms | ✅ Yes (varies by query) |

---

## 🐛 Troubleshooting

### Issue: 401 Unauthorized

**Cause**: Wrong or missing API key

**Solution**:
1. Check environment is selected: **"Icon Search Tool - Local"**
2. Verify `API_KEY` in environment matches `.env.local`:
   ```
   e2346949d99f49ca39f3388283932c63d2421d8697e86404a5312c6bbe2ca33a
   ```
3. Make sure request inherits auth from collection (not set to "No Auth")

### Issue: Connection Refused

**Cause**: API server not running

**Solution**:
```powershell
cd d:\ai-diagram-maker\ai-diagram-maker-icons
npm run dev
```

### Issue: 404 Not Found

**Cause**: Wrong API version or path

**Solution**:
- Old path: ❌ `/api/icons/search`
- New path: ✅ `/api/v1/icons/search`
- Make sure you're using the **v1** collection

### Issue: Empty Response

**Cause**: No icons in database

**Solution**:
```powershell
# Re-import icon data
npm run import:terrastruct
npm run sync:local
```

### Issue: 400 Bad Request on Search

**Cause**: Invalid request body

**Solution**:
- Query must not be empty
- Limit must be 1-100
- Category must be valid (aws, azure, dev, etc.)

---

## 📝 API Response Examples

### Get Categories Response
```json
{
  "categories": [
    { "id": "aws", "name": "AWS", "iconCount": 423 },
    { "id": "azure", "name": "Azure", "iconCount": 312 },
    { "id": "essentials", "name": "Essentials", "iconCount": 156 },
    { "id": "dev", "name": "Dev", "iconCount": 245 },
    { "id": "gcp", "name": "GCP", "iconCount": 187 },
    { "id": "tech", "name": "Tech", "iconCount": 134 },
    { "id": "infra", "name": "Infra", "iconCount": 98 }
  ],
  "total": 12
}
```

### Get Icons by Category Response
```json
{
  "icons": [
    {
      "id": "terrastruct-aws-s3-abc123",
      "name": "Amazon S3",
      "url": "https://icons.terrastruct.com/aws/Storage/Amazon-S3.svg",
      "category": "aws",
      "subcategory": "aws-storage",
      "keywords": ["s3", "storage", "bucket", "aws", "object-storage"],
      "source": "terrastruct"
    }
  ],
  "category": "aws",
  "total": 423,
  "limit": 50,
  "offset": 0
}
```

### Search Icons Response
```json
{
  "icons": [
    {
      "id": "terrastruct-postgresql-c26c23",
      "name": "PostgreSQL Database",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "category": "dev",
      "subcategory": "dev",
      "keywords": ["database", "db", "postgres", "postgresql", "sql"],
      "source": "terrastruct"
    }
  ],
  "total": 42,
  "query": "database",
  "took": 3.2
}
```

---

## 🎯 Next Steps

After verifying all APIs work:

1. ✅ **APIs are ready** - All 3 APIs tested and working
2. 🎨 **Start UI Implementation** - Begin building icon picker modal components
3. 📋 **Follow Implementation Doc** - Use `ICON-EDIT-FEATURE-IMPLEMENTATION.md` for guidance

---

## 📚 Additional Resources

- **Implementation Guide**: `/ICON-EDIT-FEATURE-IMPLEMENTATION.md`
- **API Documentation**: `/docs/api.md`
- **OpenAPI Spec**: `/specs/openapi-v1.yaml`
- **Postman Guide**: `/postman/POSTMAN-GUIDE.md`

---

## ✅ Checklist

Before starting UI development, verify:

- [ ] API server running on `http://localhost:3000`
- [ ] Postman collection imported
- [ ] Environment selected and API key configured
- [ ] **GET /api/v1/categories** - Returns all categories ✅
- [ ] **GET /api/v1/icons/category/aws** - Returns AWS icons ✅
- [ ] **GET /api/v1/icons/category/azure** - Returns Azure icons ✅
- [ ] **GET /api/v1/icons/category/essentials** - Returns Essentials icons ✅
- [ ] **POST /api/v1/icons/search** - Search "database" works ✅
- [ ] **POST /api/v1/icons/search** - Search "server" works ✅
- [ ] Pagination works (offset/limit parameters) ✅
- [ ] Authentication works (401 on missing API key) ✅
- [ ] Error handling works (400 on invalid input) ✅

---

**All APIs are ready! You can now proceed with UI implementation. 🚀**
