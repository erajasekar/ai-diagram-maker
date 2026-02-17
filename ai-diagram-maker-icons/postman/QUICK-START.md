# Quick Postman Testing Reference

## 🚀 5-Minute Quick Start

### Step 1: Start Server (30 seconds)
```powershell
cd d:\ai-diagram-maker\ai-diagram-maker-icons
npm run dev
```

### Step 2: Import to Postman (1 minute)
1. Open Postman
2. Click **Import** (top left)
3. Select files:
   - `postman/postman-collection-v1.json`
   - `postman/postman-environment.json`
4. Select environment: **"Icon Search Tool - Local (Icon Edit Feature)"**

### Step 3: Test (3 minutes)

#### Test 1: Categories (30s)
- Navigate: `1. Categories` → `List All Categories`
- Click: **Send**
- Expected: 8 categories (aws, azure, gcp, dev, etc.)

#### Test 2: Get AWS Icons (30s)
- Navigate: `2. Icons by Category` → `Get AWS Icons`
- Click: **Send**
- Expected: 50 AWS icons (out of 778 total)

#### Test 3: Search "database" (30s)
- Navigate: `3. Search Icons` → `Search - Basic Query`
- Click: **Send**
- Expected: 220 database-related icons

#### Test 4: Complete Workflow (90s)
- Navigate: `5. Icon Edit Feature Workflow`
- Run each request 1-6 in order
- Simulates complete user journey

---

## 📋 API Quick Reference

### API 1: Get Categories
```http
GET /api/v1/categories
Headers: x-api-key: {your-api-key}
```
**Returns**: List of all categories with icon counts

### API 2: Get Icons by Category
```http
GET /api/v1/icons/category/aws?limit=50&offset=0
Headers: x-api-key: {your-api-key}
```
**Returns**: Icons in AWS category (paginated)

### API 3: Search Icons
```http
POST /api/v1/icons/search
Headers: 
  x-api-key: {your-api-key}
  Content-Type: application/json
Body: 
{
  "query": "database",
  "limit": 20
}
```
**Returns**: Icons matching "database" search

---

## 🔑 API Key

Already configured in Postman environment:
```
e2346949d99f49ca39f3388283932c63d2421d8697e86404a5312c6bbe2ca33a
```

---

## ✅ Success Indicators

| Test | Success Indicator |
|------|------------------|
| Categories | Returns 8 categories |
| AWS Icons | Returns total: 778 |
| Azure Icons | Returns total: 262 |
| GCP Icons | Returns total: 187 |
| Search "database" | Returns 220+ matches |
| Response time | < 500ms |
| Status code | 200 OK |

---

## ⚠️ Troubleshooting

### Problem: 401 Unauthorized
**Solution**: Check environment is selected (top-right dropdown)

### Problem: Categories return empty
**Solution**: Restart dev server once (Ctrl+C, then `npm run dev`)

### Problem: Connection refused
**Solution**: Start dev server (`npm run dev`)

---

## 📚 Full Documentation

- **Detailed Guide**: `postman/API-TESTING-GUIDE.md`
- **Test Results**: `postman/API-READY-SUMMARY.md`
- **Implementation**: `ICON-EDIT-FEATURE-IMPLEMENTATION.md`

---

**That's it! APIs are ready for UI development! 🎉**
