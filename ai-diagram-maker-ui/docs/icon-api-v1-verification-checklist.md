# Icon API consolidation – verification checklist

All icon endpoints are now under **`/api/v1/icons/`**. Legacy routes `/api/icons/search` and `/api/icons/smart-search` have been removed.

---

## Step-by-step scenarios (how to check)

### Scenario 1: Icon picker search (POST /api/v1/icons/search)

1. Open the app and open or create a diagram.
2. Click a **shape/node** on the diagram to select it.
3. In the toolbar, use the **icon** action (e.g. “Set icon” or icon picker button) to open the **Icon Picker** modal.
4. In the picker, type a search term (e.g. `database`, `server`, `cloud`) in the search box.
5. **Check:** Results appear (grid of icons). In DevTools → **Network** tab, filter by “icons” or “search”; you should see a request to **`/api/v1/icons/search`** (POST) with status **200**. No request to `/api/icons/search`.

### Scenario 2: Icon enrichment – single node (GET /api/v1/icons/search)

1. Open a diagram that has at least one **text-only node** (no icon yet), e.g. a node named “Database” or “API”.
2. Trigger the flow that **adds icons to the diagram** (e.g. “Add icons to diagram”, “Enrich with icons”, or the same path used when generating a diagram with icons).
3. **Check:** Icons appear on the nodes. In **Network** tab you should see **`/api/v1/icons/search?q=...&limit=1`** (GET) with status **200** for each enriched label. No request to `/api/icons/search`.

### Scenario 3: Smart batch icon search (POST /api/v1/icons/smart-search)

1. Open a diagram with **several nodes** (e.g. 3–5 shapes with labels like “Server”, “Database”, “Cache”).
2. Trigger the flow that **adds icons to all nodes** in one go (e.g. “Add icons to diagram” or generate diagram with icons). This uses the smart batch API.
3. **Check:** Icons appear on multiple nodes. In **Network** tab you should see **one** request to **`/api/v1/icons/smart-search`** (POST) with status **200**. No request to `/api/icons/smart-search`.

### Scenario 4: Diagram generation with icons (both GET + smart-search)

1. Use **chat** (or your diagram-generation flow) to generate a **new diagram** that includes icons (e.g. “Draw a simple architecture with a server, database and cache”).
2. **Check:** The diagram is generated and nodes have icons. In **Network** tab you should see:
   - **`/api/v1/icons/smart-search`** (POST) and/or
   - **`/api/v1/icons/search`** (GET with `?q=...&limit=1`),
   and no calls to `/api/icons/...`.

### Scenario 5: Environment and errors

1. In **.env.local**, temporarily **remove or comment out** `ICON_SEARCH_API_KEY`.
2. Restart the dev server, then run **Scenario 1** or **2** again.
3. **Check:** You get a **500** (or 401) and a message like “Icon API key not configured”. Restore `ICON_SEARCH_API_KEY` and restart to confirm everything works again.

---

## Checklist (run after deployment or local restart)

- [ ] **Icon enrichment (single query)**  
  Trigger a flow that enriches a node with an icon (e.g. add a shape, run “enrich with icons” or equivalent).  
  Expected: Icons load; no 404 in network tab.  
  Uses: `GET /api/v1/icons/search?q=...&limit=1`

- [ ] **Smart batch icon search**  
  Trigger batch/smart icon search for multiple nodes (e.g. “add icons to all” or diagram-generation path that uses smart search).  
  Expected: Batch results return; no 404.  
  Uses: `POST /api/v1/icons/smart-search`

- [ ] **Icon picker search (POST)**  
  If you have a picker that calls search with a POST body (`query`, `category`, `limit`).  
  Expected: Search results return.  
  Uses: `POST /api/v1/icons/search`

- [ ] **Environment**  
  `ICON_SEARCH_API_KEY` (and optional `ICON_SEARCH_SERVER_URL` for server-side proxy) are set where the app runs; no 500s from “Icon API key not configured”.

- [ ] **Cache**  
  After one successful search, repeat the same query; second request should be faster (cache hit).  
  Cache keys are unchanged (e.g. `icon:search:...`, `smart-icon:...`).

## Routes summary

| Purpose              | Method | Path                           | Notes                    |
|----------------------|--------|--------------------------------|--------------------------|
| Enrichment / simple  | GET    | `/api/v1/icons/search?q=&limit=` | Used by icon-search.ts   |
| Picker / API clients | POST   | `/api/v1/icons/search`         | Body: `{ query, category?, limit }` |
| Batch smart search   | POST   | `/api/v1/icons/smart-search`   | Body: `BatchSmartSearchRequest`    |
| Categories           | GET    | `/api/v1/icons/categories`     | Unchanged                |
| Category filter      | GET    | `/api/v1/icons/category/[category]` | Unchanged        |

## If something breaks

- Confirm the failing request URL: it should be `/api/v1/icons/...`, not `/api/icons/...`.
- Check browser Network tab and server logs for 404 (old path) or 500 (e.g. missing API key / cache).
- Restart the Next.js app after env changes.
