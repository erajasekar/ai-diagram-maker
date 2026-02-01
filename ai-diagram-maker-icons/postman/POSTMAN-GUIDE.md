# Postman Collection Guide

Complete guide for importing and testing the Icon Search Tool API using Postman.

## Files Included

- `postman-collection.json` - Main API collection with all endpoints
- `postman-environment.json` - Local development environment
- `postman-environment-production.json` - Production environment template

## Quick Start

### 1. Import Collection

1. Open Postman
2. Click **Import** button (top left)
3. Drag and drop `postman-collection.json` or click to browse
4. Click **Import**

### 2. Import Environment

1. Click **Import** button again
2. Import `postman-environment.json` for local testing
3. (Optional) Import `postman-environment-production.json` for production

### 3. Select Environment

1. Click the environment dropdown (top right)
2. Select **Icon Search Tool - Local**
3. Verify variables are set:
   - `BASE_URL`: `http://localhost:3000`
   - `API_KEY`: `dev-test-key-12345`

### 4. Start Dev Server

```bash
cd ai-diagram-maker-icons
npm run dev
```

### 5. Run Tests

Click on any request and hit **Send** to test the endpoint.

---

## Collection Structure

### 📁 Health Check
- **Get Health Status** - Check API health (no auth required)

### 📁 Search Icons
- **Search - Basic Query** - Simple search with query and limit
- **Search - With Category Filter** - Filter by category
- **Search - With Source Filter** - Filter by source (terrastruct/local/custom)
- **Search - With Pagination** - Paginated results
- **Search - All Filters Combined** - All filters in one request
- **Search - No Auth (Should Fail)** - Test 401 Unauthorized
- **Search - Empty Query (Should Fail)** - Test 400 Bad Request
- **Search - Invalid Limit (Should Fail)** - Test validation

### 📁 Icon Details
- **Get Icon by ID - PostgreSQL** - Get specific icon metadata
- **Get Icon by ID - MySQL** - Get another icon
- **Get Icon - Not Found (Should Fail)** - Test 404 Not Found
- **Get Icon - No Auth (Should Fail)** - Test 401 Unauthorized

### 📁 Categories
- **List All Categories** - Get all categories with counts
- **List Categories - No Auth (Should Fail)** - Test 401 Unauthorized

### 📁 Test Workflow
Complete end-to-end test workflow:
1. Health Check
2. Search for Database Icons
3. Get Specific Icon
4. List All Categories

---

## Authentication

All endpoints (except `/api/health`) require API key authentication via the `x-api-key` header.

The collection is configured to automatically add the API key from the environment variable.

**Local API Key**: `dev-test-key-12345` (set in `.env.local`)

**Production API Key**: Update in environment variables before testing production

---

## Environment Variables

### Local Environment

```json
{
  "BASE_URL": "http://localhost:3000",
  "API_KEY": "dev-test-key-12345"
}
```

### Production Environment

```json
{
  "BASE_URL": "https://icons.aidiagrammaker.com",
  "API_KEY": "your-production-api-key-here"
}
```

**To switch environments:**
1. Click environment dropdown (top right)
2. Select desired environment
3. Click eye icon to view/edit variables

---

## Testing Workflow

### 1. Basic Testing (Happy Path)

Run these requests in order:

1. **Health Check** → Should return `status: "healthy"`
2. **Search - Basic Query** → Should return matching icons
3. **Get Icon by ID - PostgreSQL** → Should return icon details
4. **List All Categories** → Should return category list

### 2. Authentication Testing

Test auth by running "No Auth" variants:
- Should all return `401 Unauthorized`
- Error message: "Invalid or missing API key"

### 3. Validation Testing

Test input validation:
- **Search - Empty Query** → `400 Bad Request`
- **Search - Invalid Limit** → `400 Bad Request`
- **Get Icon - Not Found** → `404 Not Found`

### 4. Complete Test Suite

Use the **Test Workflow** folder to run all endpoints sequentially.

---

## Example Requests

### Search Icons

**Request:**
```http
POST http://localhost:3000/api/icons/search
x-api-key: dev-test-key-12345
Content-Type: application/json

{
  "query": "database",
  "limit": 10
}
```

**Response:**
```json
{
  "icons": [
    {
      "id": "terrastruct-postgresql-c26c23",
      "name": "Postgresql",
      "keywords": ["postgresql"],
      "category": "other",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T19:37:40.346Z"
    }
  ],
  "total": 4,
  "query": "database",
  "took": 2.5
}
```

### Get Icon by ID

**Request:**
```http
GET http://localhost:3000/api/icons/terrastruct-postgresql-c26c23
x-api-key: dev-test-key-12345
```

**Response:**
```json
{
  "id": "terrastruct-postgresql-c26c23",
  "name": "Postgresql",
  "keywords": ["postgresql"],
  "category": "other",
  "storageSource": "terrastruct",
  "url": "https://icons.terrastruct.com/dev/postgresql.svg",
  "attribution": "Terrastruct",
  "license": "MIT",
  "importedAt": "2026-02-01T19:37:40.346Z"
}
```

### List Categories

**Request:**
```http
GET http://localhost:3000/api/categories
x-api-key: dev-test-key-12345
```

**Response:**
```json
{
  "categories": [
    {
      "id": "other",
      "name": "Other",
      "iconCount": 4
    }
  ],
  "total": 1
}
```

---

## Response Times

Check the response time in Postman (bottom right of response panel).

**Expected Performance:**
- Search: < 10ms
- Get by ID: < 5ms
- Categories: < 5ms
- Health: < 1ms

---

## Testing Production

### Before Testing Production:

1. Deploy to Vercel: `vercel --prod`
2. Update production environment:
   - Set `BASE_URL` to your production URL
   - Set `API_KEY` to your production API key
3. Switch to **Icon Search Tool - Production** environment
4. Run health check first to verify deployment
5. Test all endpoints

### Production Checklist:

- [ ] Health check returns healthy status
- [ ] Search returns results in < 10ms
- [ ] Authentication works with production API key
- [ ] All error cases return proper status codes
- [ ] CORS headers present (if needed)

---

## Troubleshooting

### Connection Refused

**Problem:** `Could not get any response`

**Solution:**
1. Ensure dev server is running: `npm run dev`
2. Check `BASE_URL` in environment matches server
3. Verify port 3000 is not blocked

### 401 Unauthorized

**Problem:** All requests return 401

**Solution:**
1. Check `API_KEY` environment variable is set
2. Verify key matches `.env.local` file
3. Ensure environment is selected (top right)

### 404 Not Found

**Problem:** Endpoint returns 404

**Solution:**
1. Check URL path is correct
2. Verify server is running
3. Check for typos in endpoint path

### Empty Results

**Problem:** Search returns no results

**Solution:**
1. Import icon data: `npm run import:terrastruct`
2. Restart dev server
3. Check search query matches icon keywords

---

## Advanced Features

### Collection Variables

The collection includes default variables that can be overridden:
- `BASE_URL`: API base URL
- `API_KEY`: Authentication key

### Pre-request Scripts

Add pre-request scripts to:
- Generate dynamic test data
- Set timestamps
- Calculate signatures

### Tests Tab

Add tests to validate responses:

```javascript
// Test status code
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Test response time
pm.test("Response time is less than 10ms", function () {
    pm.expect(pm.response.responseTime).to.be.below(10);
});

// Test response body
pm.test("Response has icons array", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('icons');
    pm.expect(jsonData.icons).to.be.an('array');
});
```

### Collection Runner

Run all requests automatically:
1. Click **Collections** tab
2. Hover over collection name
3. Click **Run** button
4. Select requests to run
5. Click **Run Icon Search Tool API**

---

## Additional Resources

- [API Documentation](./docs/api.md)
- [README](./README.md)
- [Deployment Guide](./docs/deployment.md)
- [Postman Documentation](https://learning.postman.com/docs/getting-started/introduction/)

---

## Support

If you encounter issues:
1. Check server logs in terminal
2. Verify environment variables
3. Review API documentation
4. Check [Troubleshooting](#troubleshooting) section

For bug reports, create an issue in the repository.

---

**Version**: 1.0.0  
**Last Updated**: February 1, 2026
